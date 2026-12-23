package com.lifeos.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Lembretes de hábitos e fim do descanso do treino. A lista vem pronta da interface e fica guardada para sobreviver ao reinício. */
public final class Alarms extends BroadcastReceiver {
    private static final String RING = "com.lifeos.app.RING";
    private static final int REST = 9000;
    /** Com o app na tela, ele mesmo toca o fim do descanso. */
    static volatile boolean visible;

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("lembretes", Context.MODE_PRIVATE); }

    private static PendingIntent intent(Context c, int id, String title, String body) {
        Intent i = new Intent(c, Alarms.class).setAction(RING).putExtra("id", id).putExtra("title", title).putExtra("body", body);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void set(Context c, long at, PendingIntent p) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    }

    static synchronized void save(Context c, String json) throws JSONException {
        if (json.equals(prefs(c).getString("list", "[]"))) return;
        schedule(c, new JSONArray(json));
        prefs(c).edit().putString("list", json).apply();
    }

    private static void schedule(Context c, JSONArray list) throws JSONException {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        for (int i = list.length(), old = prefs(c).getInt("count", 0); i < old; i++) am.cancel(intent(c, i, "", ""));
        for (int i = 0; i < list.length(); i++) {
            JSONObject r = list.getJSONObject(i);
            PendingIntent p = intent(c, i, r.getString("title"), r.getString("body"));
            if (r.getLong("at") > System.currentTimeMillis()) set(c, r.getLong("at"), p);
            else am.cancel(p);
        }
        prefs(c).edit().putInt("count", list.length()).apply();
    }

    static void rest(Context c, long at) {
        PendingIntent p = intent(c, REST, "Fim do descanso", "Hora da próxima série.");
        if (at > System.currentTimeMillis()) set(c, at, p);
        else ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(p);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (!RING.equals(i.getAction())) {
            try { schedule(c, new JSONArray(prefs(c).getString("list", "[]"))); } catch (JSONException e) { Log.w("LifeOS", e); }
            return;
        }
        int id = i.getIntExtra("id", 0);
        if (id == REST && visible) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        String channel = id == REST ? "descanso" : "habitos";
        nm.createNotificationChannel(new NotificationChannel(channel, id == REST ? "Fim do descanso" : "Lembretes de hábitos", NotificationManager.IMPORTANCE_HIGH));
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        nm.notify(id, new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_notify).setContentTitle(i.getStringExtra("title")).setContentText(i.getStringExtra("body"))
                .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE)).setAutoCancel(true).build());
    }
}
