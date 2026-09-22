import React from 'react';
import { X, Wifi, Cpu, Globe, ShieldCheck } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function DeviceHelpModal({ isOpen, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
      <div className="bg-card w-full max-w-3xl rounded-xl border border-border shadow-lg flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold">How to Connect Biometric Devices</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8">
          
          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-primary">
              <Wifi className="w-6 h-6" />
              <h3 className="text-lg font-semibold">Method 1: Local TCP/IP (Direct Connection)</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Use this method if the biometric machine and the HRMS server are on the same local network (LAN) or connected via VPN.
            </p>
            <div className="bg-muted/30 p-4 rounded-lg border border-border space-y-2 text-sm">
              <p><strong>Step 1:</strong> On your ZKTeco device, go to <code>Comm. &gt; Ethernet</code>.</p>
              <p><strong>Step 2:</strong> Set an IP Address for the machine (e.g., <code>192.168.1.201</code>).</p>
              <p><strong>Step 3:</strong> Ensure the Subnet Mask and Gateway match your network.</p>
              <p><strong>Step 4:</strong> In HRMS, click <strong>Add New Device</strong>, select <strong>Local TCP/IP</strong>.</p>
              <p><strong>Step 5:</strong> Enter the IP Address and Port (Default is <code>4370</code>) and save.</p>
              <p><strong>Step 6:</strong> Click <strong>Test</strong> to verify the connection.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-primary">
              <Globe className="w-6 h-6" />
              <h3 className="text-lg font-semibold">Method 2: Cloud Push (ADMS)</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Use this method if the device is in a remote location (e.g., a different country or branch) and needs to send data over the internet to the HRMS.
            </p>
            <div className="bg-muted/30 p-4 rounded-lg border border-border space-y-2 text-sm">
              <p><strong>Step 1:</strong> On your ZKTeco device, go to <code>Comm. &gt; Cloud Server Setting (ADMS)</code>.</p>
              <p><strong>Step 2:</strong> Set the Server Address to your HRMS Domain/IP (e.g., <code>api.yourdomain.com</code>).</p>
              <p><strong>Step 3:</strong> Set the Server Port (e.g., <code>80</code> or <code>443</code>).</p>
              <p><strong>Step 4:</strong> Find the device's <strong>Serial Number (SN)</strong> in <code>System &gt; System Info</code>.</p>
              <p><strong>Step 5:</strong> In HRMS, click <strong>Add New Device</strong>, select <strong>Cloud Push (ADMS)</strong>.</p>
              <p><strong>Step 6:</strong> Enter the exact Serial Number and save.</p>
              <p className="text-blue-600 dark:text-blue-400 font-medium mt-2">Note: The device will automatically push new attendance logs to the server in real-time when employees punch in/out.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-amber-500">
              <ShieldCheck className="w-6 h-6" />
              <h3 className="text-lg font-semibold text-foreground">Troubleshooting Tips</h3>
            </div>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2 ml-2">
              <li>If <strong>TCP/IP connection fails</strong>, try pinging the device IP from the server command line. Check firewall rules blocking port 4370.</li>
              <li>If <strong>ADMS is not pushing data</strong>, ensure the device has internet access and DNS is configured properly on the machine.</li>
              <li>Always ensure the HRMS server IP is static and not changing.</li>
            </ul>
          </div>

        </div>

        <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-end">
          <button type="button" onClick={onClose} className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
