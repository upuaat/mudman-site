package app.mudman.test;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.view.WindowManager;
import android.widget.Toast;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** The few phone features the web app needs: save a file, open a manual elsewhere, copy text, keep the screen on. */
@CapacitorPlugin(name = "MudNative")
public class MudNative extends Plugin {

    private String pending; // held here, not in the call, because Android limits what it will carry between screens

    @Override
    public void load() {
        File[] old = shared().listFiles();
        if (old != null) for (File f : old) f.delete();
    }

    private File shared() {
        File d = new File(getContext().getCacheDir(), "shared");
        d.mkdirs();
        return d;
    }

    private File sharedFile(PluginCall call) {
        String n = call.getString("name", "file").replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "_");
        return new File(shared(), n.startsWith(".") ? "_" + n : n);
    }

    private void say(String s) {
        getActivity().runOnUiThread(() -> Toast.makeText(getContext(), s, Toast.LENGTH_LONG).show());
    }

    @PluginMethod
    public void save(PluginCall call) {
        pending = call.getString("data", "");
        call.getData().remove("data");
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "mudman.txt"));
        try {
            startActivityForResult(call, i, "saved");
        } catch (ActivityNotFoundException e) {
            pending = null;
            call.reject("This phone has no file picker.");
        }
    }

    @ActivityCallback
    private void saved(PluginCall call, ActivityResult r) {
        String text = pending;
        pending = null;
        if (call == null) return;
        Uri to = r.getResultCode() == Activity.RESULT_OK && r.getData() != null ? r.getData().getData() : null;
        if (to == null || text == null) {
            call.reject("Not saved.");
            return;
        }
        byte[] b = text.getBytes(StandardCharsets.UTF_8);
        try (OutputStream o = getContext().getContentResolver().openOutputStream(to, "wt")) {
            if (o == null) throw new IOException("no stream");
            o.write(b);
        } catch (Exception e) {
            call.reject("Not saved.");
            return;
        }
        say("Saved");
        call.resolve();
    }

    @PluginMethod
    public void piece(PluginCall call) {
        try (FileOutputStream o = new FileOutputStream(sharedFile(call), !Boolean.TRUE.equals(call.getBoolean("first", false)))) {
            o.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) {
            call.reject("The file could not be copied.");
        }
    }

    @PluginMethod
    public void open(PluginCall call) {
        try {
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", sharedFile(call));
            Intent v = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(u, call.getString("type", "application/octet-stream"))
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(v);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("No app on this phone opens that kind of file.");
        } catch (Exception e) {
            call.reject("The file could not be opened.");
        }
    }

    @PluginMethod
    public void copy(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                ClipboardManager c = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
                c.setPrimaryClip(ClipData.newPlainText("The Mud Man", call.getString("text", "")));
                call.resolve();
            } catch (Exception e) {
                call.reject("Not copied.");
            }
        });
    }

    @PluginMethod
    public void awake(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }
}
