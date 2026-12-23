# Phone and family access with Tailscale

Tailscale is a free private network between chosen devices. The dashboard stays on the computer; other devices reach it by a private `https://` address. Nothing is put on the public internet.

## Which copy goes where

| | Private copy | Shared copy |
| --- | --- | --- |
| Runs on | `127.0.0.1:3400` | `127.0.0.1:3500` |
| Shows | everything, locks on locked sections | only `shared: true`, all behind `SHARED_PASSCODE` |
| For | the owner's own devices | family |
| Address | `https://<computer>.<network>.ts.net:8443` | `https://<computer>.<network>.ts.net` |

Two things protect the private copy: the shared copy answers "not found" for everything that isn't shared, and Tailscale's access rules keep other people off port 8443. The second one isn't on by default. Tailscale's standard rule lets people a computer is shared with open **every** port of it, so the rules come first.

## Steps

The person does the sign-ins, sharing and passcodes. You can run the npm commands if you have a real shell on their computer.

**1. Install.** Tailscale from tailscale.com/download on the computer and their phone, signed in with the same account on both. If publishing later complains, turn on MagicDNS and HTTPS certificates at login.tailscale.com/admin/dns.

**2. Access rules**, at login.tailscale.com/admin/acls, in place of the rule that allows everything:

```json
"grants": [
  { "src": ["autogroup:member"], "dst": ["*"], "ip": ["*"] },
  { "src": ["autogroup:shared"], "dst": ["*"], "ip": ["tcp:443"] }
]
```

"member" is the owner's own devices, "shared" is people the computer was shared with. If the file already holds other rules, keep them and check none gives `*` or `autogroup:shared` more than port 443.

**3. Start both copies:** `npm run serve`. Leave it running.

**4. Own phone:**

```sh
npm run tailscale phone         # shows the rules from step 2 again
npm run tailscale phone ready   # publishes on port 8443
```

**5. Family.** Mark sections `shared: true`. The person writes a `SHARED_PASSCODE` into `.env.local`, different from all others, then `npm run serve:reload`. Then:

```sh
npm run tailscale share
```

This first asks port 3500 for every private page and refuses to publish unless all are "not found".

**6. Let them in.** In the admin console, under Machines: the computer, Share, send the link. **Share the machine; don't invite them as a user.** An invited user counts as a member and gets everything. They install Tailscale, accept, and open the address. Passcode by phone or in person, not next to the link. On an iPhone, Share then Add to Home Screen makes it feel like an app.

**7. Check from outside.** On a phone with Wi-Fi off and Tailscale on, open the address. Then, on a relative's device or with their help: the address with `:8443` must *not* open.

`npm run tailscale` shows what is published, `npm run tailscale off` stops it. What is published survives a restart of the computer.

## The dev version on another device

Sometimes handy while building: `tailscale serve --bg --https=10000 http://127.0.0.1:3000`, only with the rules from step 2 in place, and `tailscale serve --https=10000 off` afterwards. The starter already allows `*.ts.net` as an origin; without that the page appears but reacts to nothing.

## Not this

- **Funnel** (`tailscale funnel`) makes a page public to the whole internet. Never for the private copy. If someone wants a page open to people without Tailscale, give it its own section on a copy of its own, a long passcode, and make sure they understand anyone can find the address and try.
- **`0.0.0.0`** as the address the server listens on. It opens the private copy to everyone on the Wi-Fi, and to people the computer is shared with, whatever the published ports say.
- **One server with some paths published.** Path rules are easy to get subtly wrong. Two copies, where one can't serve private pages at all, aren't.

## When it doesn't work

| What they see | Usual cause |
| --- | --- |
| `command not found: tailscale` on a Mac | The app doesn't add the command. `npm run tailscale` finds it itself; by hand it's `/Applications/Tailscale.app/Contents/MacOS/Tailscale` |
| Address doesn't open at all | Tailscale off on the phone, computer asleep, or another VPN on |
| "502" | `npm run serve` isn't running |
| Page shows but taps do nothing | It's the dev version and its address isn't in `allowedDevOrigins` |
| Works at home, not outside | They used the Wi-Fi address instead of the `ts.net` one |
| Lock screen says to set a passcode | It isn't in `.env.local`, or repeats another one; then `npm run serve:reload` |
