package id.simasjid.remote;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RemoteNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
