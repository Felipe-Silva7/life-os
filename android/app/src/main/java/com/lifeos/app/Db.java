package com.lifeos.app;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteCursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteProgram;
import android.database.sqlite.SQLiteStatement;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.JsonWriter;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.StringWriter;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

/**
 * O banco e as cópias dele. As regras do app ficam em core/ (TypeScript); aqui só se executa SQL e se mexe em arquivos.
 * Os métodos são chamados sempre pela mesma thread do WebView, que é a dona das transações.
 */
final class Db {
    private static final Pattern BACKUP = Pattern.compile("lifeos-(\\d{4}-\\d{2}-\\d{2})(-[\\w-]+)?\\.db");
    static final Pattern PHOTO = Pattern.compile("[\\w-]+\\.(jpg|png|webp|gif)");
    private static final String FOLDER = "Documents/LifeOS/";
    private static final int KEEP_INSIDE = 30;
    private static final int KEEP_OUTSIDE = 7;

    private static Db self;

    private final Context app;
    private final File file;
    private final File backups;
    final File photos;
    final File picked;
    private SQLiteDatabase db;

    static synchronized Db get(Context c) {
        if (self == null) self = new Db(c.getApplicationContext());
        return self;
    }

    private Db(Context app) {
        this.app = app;
        file = app.getDatabasePath("lifeos.db");
        backups = new File(app.getFilesDir(), "backups");
        photos = new File(app.getFilesDir(), "arquivos");
        picked = new File(app.getCacheDir(), "restaurar");
        for (File d : new File[]{file.getParentFile(), backups, photos}) d.mkdirs();
    }

    private static SQLiteDatabase open(File f) {
        return SQLiteDatabase.openDatabase(f, new SQLiteDatabase.OpenParams.Builder()
                .addOpenFlags(SQLiteDatabase.CREATE_IF_NECESSARY | SQLiteDatabase.NO_LOCALIZED_COLLATORS)
                // Sem isto o Android APAGA um banco que ache corrompido.
                .setErrorHandler(broken -> { throw new IllegalStateException("O arquivo de dados está danificado. Restaure uma cópia."); })
                .build());
    }

    private SQLiteDatabase db() {
        if (db == null) {
            db = open(file);
            db.enableWriteAheadLogging();
            db.setForeignKeyConstraintsEnabled(true);
        }
        return db;
    }

    // ——— SQL ———

    synchronized String run(String sql, String argsJson) throws JSONException, IOException {
        SQLiteDatabase d = db();
        switch (sql) {
            case "BEGIN IMMEDIATE":
                // Só acontece se a página morreu no meio de uma gravação: o que estava pela metade é descartado.
                while (d.inTransaction()) d.endTransaction();
                d.beginTransactionNonExclusive();
                return "{}";
            case "COMMIT":
                d.setTransactionSuccessful();
                d.endTransaction();
                return "{}";
            case "ROLLBACK":
                if (d.inTransaction()) d.endTransaction();
                return "{}";
            default:
        }
        JSONArray args = new JSONArray(argsJson);
        if (!sql.startsWith("SELECT") && !sql.startsWith("PRAGMA")) {
            try (SQLiteStatement st = d.compileStatement(sql)) {
                bind(st, args);
                st.execute();
            }
            return "{}";
        }
        try (Cursor c = d.rawQueryWithFactory((x, driver, table, query) -> {
            bind(query, args);
            return new SQLiteCursor(driver, table, query);
        }, sql, null, null)) {
            StringWriter out = new StringWriter();
            JsonWriter w = new JsonWriter(out);
            String[] names = c.getColumnNames();
            w.beginObject().name("rows").beginArray();
            while (c.moveToNext()) {
                w.beginObject();
                for (int i = 0; i < names.length; i++) {
                    w.name(names[i]);
                    switch (c.getType(i)) {
                        case Cursor.FIELD_TYPE_NULL: w.nullValue(); break;
                        case Cursor.FIELD_TYPE_INTEGER: w.value(c.getLong(i)); break;
                        case Cursor.FIELD_TYPE_FLOAT: w.value(c.getDouble(i)); break;
                        default: w.value(c.getString(i));
                    }
                }
                w.endObject();
            }
            w.endArray().endObject();
            return out.toString();
        }
    }

    private static void bind(SQLiteProgram p, JSONArray args) {
        for (int i = 0; i < args.length(); i++) {
            Object v = args.opt(i);
            if (v == null || v == JSONObject.NULL) p.bindNull(i + 1);
            else if (v instanceof Integer || v instanceof Long) p.bindLong(i + 1, ((Number) v).longValue());
            else if (v instanceof Number) p.bindDouble(i + 1, ((Number) v).doubleValue());
            else p.bindString(i + 1, v.toString());
        }
    }

    // ——— Cópias ———

    private File backupFile(String name) {
        if (!BACKUP.matcher(name).matches()) throw new IllegalArgumentException("Backup inválido.");
        return new File(backups, name);
    }

    synchronized String list() throws JSONException {
        File[] all = backups.listFiles((d, n) -> BACKUP.matcher(n).matches());
        if (all == null) all = new File[0];
        Arrays.sort(all, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
        JSONArray list = new JSONArray();
        for (File f : all)
            list.put(new JSONObject().put("name", f.getName()).put("size", f.length()).put("date", f.getName().substring(7, 17))
                    .put("when", java.time.Instant.ofEpochMilli(f.lastModified()).toString()));
        return new JSONObject().put("list", list).put("dir", FOLDER).toString();
    }

    private void copyTo(File target) throws IOException {
        // Traz para o arquivo principal o que ainda está no diário do SQLite; depois disso ele é uma cópia íntegra.
        try (Cursor c = db().rawQuery("PRAGMA wal_checkpoint(TRUNCATE)", null)) {
            if (!c.moveToFirst() || c.getInt(0) != 0) throw new IOException("O banco está ocupado. Tente de novo.");
        }
        File part = new File(target.getPath() + ".parte");
        Files.copy(file.toPath(), part.toPath(), StandardCopyOption.REPLACE_EXISTING);
        Files.move(part.toPath(), target.toPath(), StandardCopyOption.REPLACE_EXISTING);
    }

    private static String warn(Exception e) {
        return e.getMessage() == null ? "falha ao copiar" : e.getMessage();
    }

    synchronized String daily(String day) throws IOException, JSONException {
        File target = backupFile("lifeos-" + day + ".db");
        Object warning = JSONObject.NULL;
        if (!target.exists()) {
            copyTo(target);
            prune();
            try { export(target, "life-os-" + day + ".zip"); } catch (Exception e) { warning = warn(e); }
        }
        return new JSONObject().put("warning", warning).toString();
    }

    synchronized String backup(String name) throws IOException, JSONException {
        File target = backupFile(name);
        copyTo(target);
        Object warning = JSONObject.NULL;
        if (name.contains("-manual"))
            try { export(target, "life-os-" + name.substring(7, 17) + ".zip"); } catch (Exception e) { warning = warn(e); }
        return new JSONObject().put("name", name).put("warning", warning).toString();
    }

    /** Mantém as 30 diárias mais novas. As manuais e as de segurança ficam. */
    private void prune() {
        File[] daily = backups.listFiles((d, n) -> n.matches("lifeos-\\d{4}-\\d{2}-\\d{2}\\.db"));
        if (daily == null) return;
        Arrays.sort(daily, (a, b) -> b.getName().compareTo(a.getName()));
        for (int i = KEEP_INSIDE; i < daily.length; i++) daily[i].delete();
    }

    /** Arquivo único com banco e fotos em Documentos/LifeOS. Continua lá mesmo se o app for desinstalado. */
    private Uri export(File from, String name) throws IOException {
        ContentResolver cr = app.getContentResolver();
        Uri table = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, "application/zip");
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, FOLDER);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = cr.insert(table, v);
        if (uri == null) throw new IOException("o Android não deixou gravar em Documentos");
        try (OutputStream raw = cr.openOutputStream(uri)) {
            pack(raw, from);
        } catch (Exception e) {
            cr.delete(uri, null, null);
            throw e;
        }
        v.clear();
        v.put(MediaStore.MediaColumns.IS_PENDING, 0);
        cr.update(uri, v, null, null);
        pruneOutside(cr, table, name, ContentUris.parseId(uri));
        return uri;
    }

    /** A cópia nova já está pronta: agora saem a anterior do mesmo dia e as antigas demais. */
    private void pruneOutside(ContentResolver cr, Uri table, String name, long fresh) {
        String[] cols = {MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME};
        try (Cursor c = cr.query(table, cols, "relative_path = ? AND owner_package_name = ? AND _display_name LIKE 'life-os-%.zip'",
                new String[]{FOLDER, app.getPackageName()}, "_id DESC")) {
            if (c == null) return;
            String day = name.substring(0, 18);
            for (int kept = 1; c.moveToNext(); ) {
                long id = c.getLong(0);
                if (id == fresh) continue;
                if (c.getString(1).startsWith(day) || ++kept > KEEP_OUTSIDE) cr.delete(ContentUris.withAppendedId(table, id), null, null);
            }
        }
    }

    private void pack(OutputStream raw, File from) throws IOException {
        try (ZipOutputStream zip = new ZipOutputStream(raw)) {
            put(zip, from, "lifeos.db");
            File[] all = photos.listFiles();
            if (all != null) for (File f : all) put(zip, f, "arquivos/" + f.getName());
        }
    }

    private static void put(ZipOutputStream zip, File f, String name) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        Files.copy(f.toPath(), zip);
        zip.closeEntry();
    }

    synchronized Uri shareable(String day) throws IOException {
        File tmp = new File(app.getCacheDir(), "enviar.db");
        try {
            copyTo(tmp);
            File dir = Share.dir(app);
            clear(dir);
            dir.mkdirs();
            File zip = new File(dir, "life-os-" + day + ".zip");
            try (OutputStream raw = new FileOutputStream(zip)) { pack(raw, tmp); }
            return Share.uri(zip);
        } finally {
            tmp.delete();
        }
    }

    // ——— Restauração ———

    synchronized void restore(String name, String safety) throws IOException {
        File from = backupFile(name);
        if (!from.exists()) throw new IOException("Backup não encontrado.");
        File tmp = new File(app.getCacheDir(), "restaurar.db");
        Files.copy(from.toPath(), tmp.toPath(), StandardCopyOption.REPLACE_EXISTING);
        swap(tmp, safety);
    }

    /** Aplica o arquivo que o usuário escolheu: o .zip feito por este app ou um .db do Life OS do computador. */
    synchronized void applyPicked(String safety) throws IOException {
        File tmp = new File(app.getCacheDir(), "restaurar.db");
        File shots = new File(app.getCacheDir(), "restaurar-fotos");
        clear(shots);
        tmp.delete();
        try {
            byte[] head = new byte[2];
            try (InputStream in = new FileInputStream(picked)) { in.read(head); }
            if (head[0] == 'P' && head[1] == 'K') {
                shots.mkdirs();
                try (ZipInputStream zip = new ZipInputStream(new FileInputStream(picked))) {
                    for (ZipEntry e = zip.getNextEntry(); e != null; e = zip.getNextEntry()) {
                        String n = e.getName();
                        String photo = n.startsWith("arquivos/") ? n.substring(9) : "";
                        if (n.equals("lifeos.db")) Files.copy(zip, tmp.toPath(), StandardCopyOption.REPLACE_EXISTING);
                        else if (PHOTO.matcher(photo).matches()) Files.copy(zip, new File(shots, photo).toPath(), StandardCopyOption.REPLACE_EXISTING);
                    }
                }
            } else Files.copy(picked.toPath(), tmp.toPath(), StandardCopyOption.REPLACE_EXISTING);
            swap(tmp, safety);
            File[] all = shots.listFiles();
            if (all != null) for (File f : all) Files.move(f.toPath(), new File(photos, f.getName()).toPath(), StandardCopyOption.REPLACE_EXISTING);
        } finally {
            clear(shots);
            picked.delete();
        }
    }

    private void swap(File fresh, String safety) throws IOException {
        verify(fresh);
        // Se o banco atual está ilegível, a restauração é justamente o conserto: guarda o arquivo como está.
        try { copyTo(backupFile(safety)); } catch (RuntimeException e) {
            if (file.exists()) Files.copy(file.toPath(), backupFile(safety).toPath(), StandardCopyOption.REPLACE_EXISTING);
        }
        if (db != null) db.close();
        db = null;
        SQLiteDatabase.deleteDatabase(file);
        Files.move(fresh.toPath(), file.toPath(), StandardCopyOption.REPLACE_EXISTING);
    }

    private static void verify(File f) throws IOException {
        String bad = "Este arquivo não é uma cópia válida do Life OS. Seus dados atuais continuam intactos.";
        try (InputStream in = new FileInputStream(f)) {
            byte[] head = new byte[15];
            if (in.read(head) != 15 || !new String(head).equals("SQLite format 3")) throw new IOException(bad);
        }
        try (SQLiteDatabase d = open(f)) {
            boolean ok;
            try (Cursor c = d.rawQuery("PRAGMA integrity_check", null)) { ok = c.moveToFirst() && "ok".equals(c.getString(0)); }
            try (Cursor c = d.rawQuery("SELECT 1 FROM sqlite_master WHERE name = 'transactions'", null)) { ok = ok && c.moveToFirst(); }
            if (!ok) throw new IOException(bad);
        } catch (RuntimeException e) {
            throw new IOException(bad);
        }
        new File(f.getPath() + "-wal").delete();
        new File(f.getPath() + "-shm").delete();
    }

    private static void clear(File dir) {
        File[] all = dir.listFiles();
        if (all != null) for (File f : all) f.delete();
        dir.delete();
    }

    // ——— Fotos ———

    String saveImage(byte[] b) throws IOException, JSONException {
        String ext = b.length > 12 && (b[0] & 0xff) == 0xff && (b[1] & 0xff) == 0xd8 ? "jpg"
                : b.length > 12 && (b[0] & 0xff) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G' ? "png"
                : b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[8] == 'W' && b[9] == 'E' ? "webp"
                : b.length > 12 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' ? "gif" : null;
        if (ext == null) throw new IOException("Envie uma imagem JPG, PNG, WebP ou GIF.");
        String name = java.util.UUID.randomUUID() + "." + ext;
        try (OutputStream out = new FileOutputStream(new File(photos, name))) { out.write(b); }
        return new JSONObject().put("url", "/files/" + name).toString();
    }
}
