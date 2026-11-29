package org.khora.lulu;

import android.content.ComponentName;
import android.content.pm.PackageManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;

@CapacitorPlugin(name = "LuAppearance")
public class LuAppearancePlugin extends Plugin {
    private static final Map<String, String> ALIASES = new LinkedHashMap<>();

    static {
        ALIASES.put("default", ".MainActivityLandscape");
        ALIASES.put("LuLinen", ".MainActivityLinen");
        ALIASES.put("LuPaper", ".MainActivityPaper");
        ALIASES.put("LuLeafy", ".MainActivityLeafy");
    }

    private ComponentName component(String alias) {
        String packageName = getContext().getPackageName();
        return new ComponentName(packageName, packageName + alias);
    }

    @PluginMethod
    public synchronized void getIcon(PluginCall call) {
        PackageManager manager = getContext().getPackageManager();
        String selected = "default";
        for (Map.Entry<String, String> entry : ALIASES.entrySet()) {
            if (manager.getComponentEnabledSetting(component(entry.getValue())) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
                selected = entry.getKey();
                break;
            }
        }
        JSObject result = new JSObject();
        result.put("name", selected);
        result.put("supported", true);
        call.resolve(result);
    }

    @PluginMethod
    public synchronized void setIcon(PluginCall call) {
        String name = call.getString("name", "default");
        String selectedAlias = ALIASES.get(name);
        if (selectedAlias == null) {
            call.reject("Unknown app icon.");
            return;
        }
        PackageManager manager = getContext().getPackageManager();
        int flags = PackageManager.DONT_KILL_APP;
        int enabled = PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
        int disabled = PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                var settings = new ArrayList<PackageManager.ComponentEnabledSetting>();
                for (String alias : ALIASES.values()) {
                    settings.add(new PackageManager.ComponentEnabledSetting(component(alias), alias.equals(selectedAlias) ? enabled : disabled, flags));
                }
                manager.setComponentEnabledSettings(settings);
            } else {
                manager.setComponentEnabledSetting(component(selectedAlias), enabled, flags);
                for (String alias : ALIASES.values()) {
                    if (!alias.equals(selectedAlias)) manager.setComponentEnabledSetting(component(alias), disabled, flags);
                }
            }
            JSObject result = new JSObject();
            result.put("name", name);
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("Could not change the app icon.", error);
        }
    }
}
