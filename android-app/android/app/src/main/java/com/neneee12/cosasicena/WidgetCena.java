package com.neneee12.cosasicena;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import java.time.DayOfWeek;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget "Stasera": il piatto di stasera, a che ora cominciare e cosa c'è domani. */
public class WidgetCena extends AppWidgetProvider {

    static void aggiornaTutti(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, WidgetCena.class));
        for (int id : ids) m.updateAppWidget(id, viste(ctx));
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, viste(ctx));
    }

    private static PendingIntent apri(Context ctx, String percorso, int codice) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("cosasicena://" + percorso), ctx, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, codice, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static JSONObject giorno(JSONArray giorni, LocalDate d) {
        if (giorni == null) return null;
        String s = d.toString();
        for (int i = 0; i < giorni.length(); i++) {
            JSONObject g = giorni.optJSONObject(i);
            if (g != null && s.equals(g.optString("data"))) return g;
        }
        return null;
    }

    static RemoteViews viste(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_cena);
        String piatto, riga, domani = "";
        JSONArray giorni = null;
        String cena = "20:00";
        try {
            String dati = ctx.getSharedPreferences(CosaSiCenaPlugin.PREFS, Context.MODE_PRIVATE).getString("dati", "");
            if (!dati.isEmpty()) {
                JSONObject o = new JSONObject(dati);
                giorni = o.optJSONArray("giorni");
                cena = o.optString("cena", cena);
            }
        } catch (Exception ignored) {}
        LocalDate oggi = LocalDate.now();
        JSONObject g = giorno(giorni, oggi);
        if (giorni == null) {
            piatto = "Apri l'app";
            riga = "Qui comparirà la cena di stasera.";
        } else if (g == null) {
            DayOfWeek wd = oggi.getDayOfWeek();
            piatto = wd == DayOfWeek.FRIDAY ? "Serata libera" : wd == DayOfWeek.SATURDAY ? "Menù nuovo" : "Nessun piano";
            riga = wd == DayOfWeek.SATURDAY ? "Tocca per guardarlo e confermarlo." : wd == DayOfWeek.FRIDAY ? "Il piano riparte domenica." : "Tocca per preparare la settimana.";
        } else if (g.optBoolean("fuori")) {
            piatto = "Si mangia fuori";
            riga = "Niente da cucinare stasera.";
        } else if (g.optString("piatto").isEmpty()) {
            piatto = "Da scegliere";
            riga = "Tocca per farti proporre un piatto.";
        } else {
            piatto = g.optString("piatto");
            String chi = g.optString("chi");
            riga = "Inizia alle " + g.optString("inizio") + " · " + g.optInt("min") + " min" + (chi.isEmpty() ? "" : " · " + chi);
        }
        JSONObject gd = giorno(giorni, oggi.plusDays(1));
        if (gd != null) {
            domani = gd.optBoolean("fuori") ? "Domani: fuori" : gd.optString("piatto").isEmpty() ? "Domani: da scegliere" : "Domani: " + gd.optString("piatto");
        }
        v.setTextViewText(R.id.w_lab, "STASERA · A TAVOLA ALLE " + cena);
        v.setTextViewText(R.id.w_piatto, piatto);
        v.setTextViewText(R.id.w_riga, riga);
        v.setTextViewText(R.id.w_domani, domani);
        v.setViewVisibility(R.id.w_domani, domani.isEmpty() ? android.view.View.GONE : android.view.View.VISIBLE);
        String dove = g == null && giorni != null ? "piano" : "stasera";
        v.setOnClickPendingIntent(R.id.w_root, apri(ctx, dove, 1));
        v.setOnClickPendingIntent(R.id.w_spesa, apri(ctx, "aggiungi", 2));
        return v;
    }
}
