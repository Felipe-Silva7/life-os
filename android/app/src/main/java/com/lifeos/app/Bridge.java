package com.lifeos.app;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.concurrent.Callable;

/** O que a interface pode pedir ao Android. O contrato em TypeScript está em src/phone.ts. */
final class Bridge {
    private final MainActivity ui;
    private final Db db;

    Bridge(MainActivity ui) {
        this.ui = ui;
        db = Db.get(ui);
    }

    /** Exceção não atravessa para o JavaScript: vira { error }. */
    private static String safely(Callable<String> work) {
        try {
            return work.call();
        } catch (Exception e) {
            Log.w("LifeOS", e);
            try { return new JSONObject().put("error", e.getMessage() == null ? e.toString() : e.getMessage()).toString(); }
            catch (JSONException impossible) { return "{\"error\":\"erro\"}"; }
        }
    }

    @JavascriptInterface public String sql(String sql, String args) { return safely(() -> db.run(sql, args)); }
    @JavascriptInterface public String saveImage(String base64) { return safely(() -> db.saveImage(Base64.decode(base64, Base64.DEFAULT))); }
    @JavascriptInterface public String backups() { return safely(db::list); }
    @JavascriptInterface public String daily(String day) { return safely(() -> db.daily(day)); }
    @JavascriptInterface public String backup(String name) { return safely(() -> db.backup(name)); }
    @JavascriptInterface public String restore(String name, String safety) { return safely(() -> { db.restore(name, safety); return "{}"; }); }
    @JavascriptInterface public String applyPicked(String safety) { return safely(() -> { db.applyPicked(safety); return "{}"; }); }
    @JavascriptInterface public void pickBackup() { ui.runOnUiThread(ui::pickBackup); }

    @JavascriptInterface
    public String share() {
        return safely(() -> {
            Uri uri = db.shareable(java.time.LocalDate.now().toString());
            Intent send = new Intent(Intent.ACTION_SEND).setType("application/zip").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri(null, uri));
            ui.runOnUiThread(() -> ui.startActivity(Intent.createChooser(send, "Enviar cópia do Life OS")));
            return "{}";
        });
    }

    @JavascriptInterface
    public String notifications() {
        if (((NotificationManager) ui.getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled()) return "granted";
        boolean canAsk = Build.VERSION.SDK_INT >= 33 && ui.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && (!ui.getPreferences(Context.MODE_PRIVATE).getBoolean("asked", false) || ui.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS));
        return canAsk ? "default" : "denied";
    }

    @JavascriptInterface public void askNotifications() { ui.runOnUiThread(ui::askNotifications); }
    @JavascriptInterface public void reminders(String json) { safely(() -> { Alarms.save(ui, json); return ""; }); }
    @JavascriptInterface public void rest(double at) { Alarms.rest(ui, (long) at); }
    @JavascriptInterface public void dark(boolean on) { ui.runOnUiThread(() -> ui.paint(on)); }
    @JavascriptInterface public void print() { ui.runOnUiThread(ui::print); }
}
