import { Button, Dialog } from '@/components/ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const WAYS = [
  {
    title: 'On your own network (TCP/IP)',
    when: 'Use this when the device and the app server are on the same network, or joined by a VPN.',
    steps: [
      'On the ZKTeco device, open Comm. then Ethernet.',
      'Give it an IP address, for example 192.168.1.201.',
      'Check that the subnet mask and gateway match your network.',
      'Here, press Add a device and choose Local network.',
      'Type the address and the port (4370 if you have not changed it), then save.',
      'Press Test to see if it answers.',
    ],
  },
  {
    title: 'Over the internet (cloud push, ADMS)',
    when: 'Use this for a branch or site far away. The device sends each punch to the app by itself.',
    steps: [
      'On the ZKTeco device, open Comm. then Cloud Server Setting (ADMS).',
      'Type your app address as the server, for example api.yourdomain.com.',
      'Type the port, 80 or 443.',
      'Find the serial number (SN) in System then System Info.',
      'Here, press Add a device and choose Cloud push.',
      'Type the same serial number and save.',
    ],
  },
];

export default function DeviceHelpModal({ isOpen, onClose }: Props) {
  if (!isOpen) return null;
  return (
    <Dialog wide onClose={onClose} title="How to connect a punch device" description="There are two ways. Pick the one that fits where the device is." footer={<Button onClick={onClose}>Close</Button>}>
      <div className="grid gap-6 md:grid-cols-2">
        {WAYS.map((way) => (
          <section key={way.title}>
            <h3 className="font-medium">{way.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{way.when}</p>
            <ol className="mt-4 space-y-3 text-sm">
              {way.steps.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-soft text-soft-foreground">{i + 1}</span>
                  <span className="pt-1">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <section className="mt-6 rounded-xl bg-muted p-4 text-sm">
        <h3 className="font-medium">If it does not work</h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted-foreground">
          <li>Local network: ping the device from the server, and check that the firewall lets port 4370 through.</li>
          <li>Cloud push: check that the device has internet and the right DNS.</li>
          <li>The app server needs a fixed address that does not change.</li>
        </ul>
      </section>
    </Dialog>
  );
}
