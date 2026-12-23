package com.lifeos.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/** Entrega a cópia que o usuário mandou enviar, só ao app que ele escolheu e só para leitura. */
public final class Share extends ContentProvider {
    static File dir(Context c) { return new File(c.getCacheDir(), "enviar"); }
    static Uri uri(File f) { return Uri.parse("content://com.lifeos.app.enviar/" + f.getName()); }

    private File file(Uri uri) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || !name.matches("life-os-[\\d-]+\\.zip")) throw new FileNotFoundException();
        return new File(dir(getContext()), name);
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return "application/zip"; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new SecurityException("somente leitura");
        return ParcelFileDescriptor.open(file(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] cols, String where, String[] args, String order) {
        String[] want = cols == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : cols;
        MatrixCursor c = new MatrixCursor(want, 1);
        try {
            File f = file(uri);
            MatrixCursor.RowBuilder row = c.newRow();
            for (String w : want) row.add(OpenableColumns.DISPLAY_NAME.equals(w) ? f.getName() : OpenableColumns.SIZE.equals(w) ? (Object) f.length() : null);
        } catch (FileNotFoundException e) {
            return c;
        }
        return c;
    }

    @Override public Uri insert(Uri u, ContentValues v) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri u, String w, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri u, ContentValues v, String w, String[] a) { throw new UnsupportedOperationException(); }
}
