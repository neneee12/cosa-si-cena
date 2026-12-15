package com.neneee12.cosasicena;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Arrays;
import java.util.List;

/**
 * Ponte tra la web app e Android:
 * - aggiornaWidget: la web app manda il menù della settimana, il widget sulla Home lo mostra;
 * - prendiLink / evento "link": testo, link o foto condivisi verso l'app, scorciatoie dell'icona e tocchi sul widget.
 */
@CapacitorPlugin(name = "CosaSiCena")
public class CosaSiCenaPlugin extends Plugin {

    static final String PREFS = "cosasicena_widget";
    private static final int MAX_FOTO = 12 * 1024 * 1024;
    private static final List<String> PERCORSI = Arrays.asList("stasera", "adesso", "piano", "aggiungi", "oggi", "settimana", "spesa", "ricette", "tu");
    private static final String USATO = "cosasicena.usato";

    @PluginMethod
    public void aggiornaWidget(PluginCall call) {
        String dati = call.getString("dati", "");
        Context ctx = getContext();
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("dati", dati).apply();
        WidgetCena.aggiornaTutti(ctx);
        call.resolve();
    }

    /** Il link con cui è stata aperta l'app (una volta sola), o un oggetto vuoto. */
    @PluginMethod
    public void prendiLink(PluginCall call) {
        Intent intent = getActivity().getIntent();
        JSObject link = null;
        if (intent != null && !intent.getBooleanExtra(USATO, false)) {
            link = leggi(intent);
            intent.putExtra(USATO, true);
        }
        call.resolve(link != null ? link : new JSObject());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        JSObject link = leggi(intent);
        intent.putExtra(USATO, true);
        if (link != null) notifyListeners("link", link, true);
    }

    private JSObject leggi(Intent intent) {
        String action = intent.getAction();
        String type = intent.getType();
        JSObject out = new JSObject();
        if (Intent.ACTION_SEND.equals(action)) {
            if (type != null && type.startsWith("image/")) {
                Uri uri = streamUri(intent);
                String data = uri != null ? dataUrl(uri, type) : null;
                if (data == null) return null;
                out.put("immagine", data);
                out.put("nome", "foto-condivisa.jpg");
                return out;
            }
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (text == null) {
                CharSequence cs = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
                text = cs != null ? cs.toString() : null;
            }
            if (text == null || text.trim().isEmpty()) return null;
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            if (subject != null && !subject.trim().isEmpty() && !text.contains(subject) && !text.trim().matches("(?s)^https?://\\S+$")) {
                text = subject.trim() + "\n" + text;
            }
            out.put("hash", "importa=" + Uri.encode(text));
            return out;
        }
        if (Intent.ACTION_VIEW.equals(action) && intent.getData() != null) {
            Uri u = intent.getData();
            if (!"cosasicena".equals(u.getScheme())) return null;
            String host = u.getHost() == null ? "" : u.getHost();
            if (!PERCORSI.contains(host)) return null;
            out.put("hash", host);
            return out;
        }
        return null;
    }

    @SuppressWarnings("deprecation")
    private Uri streamUri(Intent intent) {
        if (Build.VERSION.SDK_INT >= 33) return intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class);
        return intent.getParcelableExtra(Intent.EXTRA_STREAM);
    }

    private String dataUrl(Uri uri, String type) {
        ContentResolver cr = getContext().getContentResolver();
        try (InputStream in = cr.openInputStream(uri)) {
            if (in == null) return null;
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] b = new byte[64 * 1024];
            int n;
            while ((n = in.read(b)) > 0) {
                buf.write(b, 0, n);
                if (buf.size() > MAX_FOTO) return null;
            }
            String mime = cr.getType(uri);
            if (mime == null || !mime.startsWith("image/")) mime = type.contains("*") ? "image/jpeg" : type;
            return "data:" + mime + ";base64," + Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return null;
        }
    }
}
