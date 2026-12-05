# AlarmDecoder

DSC- und Honeywell-Alarmzentralen über AlarmDecoder: scharf, unscharf, Zonen, Relais

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **AlarmDecoder** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Voraussetzungen

Ein [AlarmDecoder](https://www.alarmdecoder.com) (AD2PI, AD2USB oder AD2SERIAL), angeschlossen an Ihre Honeywell/Ademco-Vista- oder DSC-Zentrale und in Ihrem lokalen Netzwerk über **ser2sock** erreichbar (Standardport 10000). Alles bleibt lokal: keine Cloud, kein Konto.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und füllen Sie aus:

- **AlarmDecoder-Adresse** und **Port**: wo ser2sock lauscht.
- **Zentralentyp**: Honeywell / Ademco oder DSC.
- **Alarmcode**: wird auf dem virtuellen Tastenfeld zum Scharf- und Unscharfschalten eingegeben. Gladys speichert ihn, er wird nie protokolliert.
- **Zonen**: `Nummer=Name`, durch Komma getrennt, optional mit `:opening` (Standard), `:motion` oder `:presence`. Beispiel: `1=Haustür, 2=Flur:motion`.
- **Relais**: `Adresse:Kanal=Name`, durch Komma getrennt. Beispiel: `12:1=Garagentor`.

Speichern Sie und nutzen Sie dann **Verbindung testen**. Zonen und Relais werden zu Geräten, sobald Sie sie in Gladys hinzufügen.

## Verwendung

- **Zentrale**: extern scharf, intern scharf, bereit, Alarm läuft, Feueralarm, Netzspannung, Akku schwach, Gong.
- **Zonen**: offen/geschlossen. Die Zentrale meldet nur offene Zonen: Eine Zone gilt als geschlossen, sobald die Zentrale wieder bereit ist oder 30 Sekunden nach ihrer letzten Meldung.
- **Relais**: Zustand, den die Relais-Erweiterungen melden.

Alle Geräte sind absichtlich schreibgeschützt: Ein „alles ausschalten“ kann Ihr Haus nie unscharf schalten. Schalten Sie über eine Szene oder das Widget scharf und unscharf.

## Szenen und Dashboards

Auslöser: **Alarmmodus geändert** (Filter nach neuem Modus), **Alarm ausgelöst**, **Feueralarm**, **Zone geöffnet** (Filter nach Zone), **Stromproblem** (Netzausfall oder Akku schwach), **AlarmDecoder offline**.

Aktion: **Alarmmodus setzen** (unscharf, intern scharf, extern scharf, Nacht scharf bei Honeywell). Die Ausgabe `sent` zeigt, ob der Befehl gesendet wurde. Zum Unscharfschalten ist der Alarmcode nötig.

Widget: **Alarmstatus** zeigt Verbindung, Modus, Bereitschaft, Alarm, Feuer, Strom und offene Zonen. Die Option _Schaltflächen für Scharf/Unscharf anzeigen_ ist standardmäßig aus: Aktivieren Sie sie nur auf Dashboards, die sonst niemand erreicht.

## Einschränkungen

Der DSC-Nachtmodus und Funkzonen (RFX) werden noch nicht unterstützt.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-alarmdecoder/issues).
