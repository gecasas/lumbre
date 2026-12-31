# Lumbre's privacy policy

*[Leer en español](PRIVACIDAD.md). Last updated: 31 December 2026.*

Lumbre is a personal planner for your computer, published by gecasas. **Your data stays on your computer. We don't receive it, and we have no server it could be sent to.** There are no accounts, no telemetry, no ads and no tracking, and nothing is sold or shared.

## What Lumbre keeps

Only what you write or choose:

- Your habits and what you mark each day, your streaks and your pauses. Some may be about your health, such as sleep or giving up smoking.
- Your mood, your energy and your notes.
- Your calendar, your goals and your lists, and your birthday if you add it.
- The income and spending you note down. Lumbre doesn't connect to any bank and doesn't ask for account or card numbers.
- The name of the city you choose and its approximate position. Lumbre doesn't use your computer's location.
- Your settings and the album of the landscape.

It's kept so that Lumbre can show it to you and do its sums. It's never used for anything else.

## Your consent

The Microsoft Store version asks for it before saving anything: after you choose the language, and before copying the data from the version from our website if you had it. It says that Lumbre saves what you note down about your habits, mood, sleep and money, only on this computer, and that nobody else receives it. If you don't accept, it closes without saving anything and asks you again next time.

When you accept, the date and the version of the text are noted in `consentimiento.json`, in your data folder. You can read it again in Settings > Your data. To withdraw it, delete your data as explained in “How to delete everything”; if you use Lumbre again after that, it will ask you again.

## Where it's kept

| Version | Folder |
|---|---|
| Microsoft Store | `C:\Users\<you>\Lumbre` |
| Windows, from our website | `%LOCALAPPDATA%\io.github.gecasas.lumbre` |
| Linux | `~/.local/share/io.github.gecasas.lumbre` |

There's a backup every day, in the same place, and also in a second folder if you choose one. If that folder syncs with the internet, your backups will go wherever that service takes them. What you export goes to `Documents\Lumbre`.

**The data, the backups and the exports aren't encrypted.** They're protected by your computer's user account: anyone who can open your files can read them. If that worries you, turn on your disk's encryption.

The secret address of a Google calendar works like a password, so it's kept in Windows Credential Manager or your Linux keyring, and never in the database, the backups or the exports.

If you had the version from our website, the Microsoft Store one copies its data once you accept that it saves it. It does so inside your computer and doesn't change the original.

## What leaves your computer

| Where | When | What it sends |
|---|---|---|
| [Open-Meteo](https://open-meteo.com/en/terms) | To show the weather | The city's coordinates, to two decimal places |
| Open-Meteo | When you search for a city | What you type |
| [Google](https://policies.google.com/privacy) | Only if you connect a calendar | That calendar's secret address, to download it. Lumbre never changes anything in Google |

As with any connection, those services see your IP address. Links open in your browser, and only when you click them. If Windows doesn't have WebView2, a part of Windows made by Microsoft, it has to be downloaded from Microsoft.

Microsoft, as the owner of the Store, may collect data on installs and failures under [its own policy](https://privacy.microsoft.com/privacystatement). We may see those figures as totals, never with what you write in Lumbre.

## What you can do

- **See and take your data:** Settings > Your data > Export as JSON.
- **Change it or delete it:** everything you write can be edited and deleted in Lumbre. Backups made earlier still have it until they're replaced or you delete them.
- **Stop the connections:** remove your Google calendars in Settings. The weather needs the internet; without it, Lumbre still works.

## How to delete everything

This is also how you withdraw your consent.

**Uninstalling the Microsoft Store version doesn't delete your data**, so you don't lose it by accident. To delete it:

1. In Lumbre, open Settings and remove your Google calendars. That deletes their addresses from Credential Manager; uninstalling doesn't. If you've already uninstalled it, look for the entries with “Lumbre” in their name in Credential Manager and remove them.
2. Uninstall Lumbre.
3. Delete the folder `C:\Users\<you>\Lumbre`.
4. If you used them, delete the second backup folder and `Documents\Lumbre`.

The version from our website asks whether to delete the data when you uninstall it. On Linux, delete its folder yourself.

## Children

Lumbre is suitable for all ages and collects nothing from anyone, children included.

## Changes and questions

If this policy changes, the new version will be here with its date, and [its history](https://github.com/gecasas/lumbre/commits/main/PRIVACY.md) is public. For questions, [open an issue](https://github.com/gecasas/lumbre/issues). It's public: don't include personal data.
