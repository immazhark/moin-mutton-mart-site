# Owner guide: managing the shop page

Open `/admin/` (the "Manage shop" link in the footer) on your phone and sign in with the approved Google account.
Anyone else who signs in sees "not approved" and nothing else.

## What you can change

- **Taking online requests**: switch off to stop requests (for example when closed early). Customers see a message and a call prompt.
- **Show rates to customers**: off means every item says "Ask for today's rate". Your saved rates are kept.
- For each product:
  - **Show on the website**: untick to hide it completely.
  - **Availability**: Available, Sold out (customers cannot add it), or Ask the shop.
  - **Rate in ₹**: leave empty if unknown. A rate is only ever shown once its charging basis (per kg, piece or set) is confirmed.
  - **More options**: show/hide the rate for this item only, optional stock count, and smallest / step / largest request.

## Saving

Changes are not live until you press **Save changes**. The bar at the bottom shows how many are waiting.

- **Saved. Version N is now live**: customers see it on their next visit or refresh.
- **The shop data changed since you opened it**: someone else saved first. Nothing was overwritten. Your edits are kept, and items changed in both places are named. Check them and save again.
- **Could not reach the server**: nothing was saved. Press Save again; it will not be applied twice.
- **Could not confirm whether the save went through**: press **Reload shop data** to see what is live before saving again.
- **Your sign-in or access has ended**: sign in again; your edits stay on screen.

Leaving the page with unsaved changes asks you to confirm.

## Backup

**Download backup** saves the live shop data as a file on your phone. **Load a backup** reads one back into the editor;
nothing changes until you review it and press Save. Keep backup files private.

## Not yet verified

The editor has been tested with the local test database only. It has not been used on a phone with real sign-in.
