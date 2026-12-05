# AlarmDecoder

DSC and Honeywell alarm panels via AlarmDecoder: arm, disarm, zones, relays

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **AlarmDecoder** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Requirements

An [AlarmDecoder](https://www.alarmdecoder.com) (AD2PI, AD2USB or AD2SERIAL) wired to your Honeywell/Ademco Vista or DSC panel and reachable on your local network through **ser2sock** (port 10000 by default). Everything stays local: no cloud, no account.

## Configuration

Open the **Configuration** tab and fill in:

- **AlarmDecoder address** and **Port**: where ser2sock listens.
- **Panel type**: Honeywell / Ademco or DSC.
- **Alarm code**: typed on the virtual keypad to arm and disarm. It is stored by Gladys and never written to the logs.
- **Zones**: comma separated `number=Name`, optionally `:opening` (default), `:motion` or `:presence`. Example: `1=Front door, 2=Hall:motion`.
- **Relays**: comma separated `address:channel=Name`. Example: `12:1=Garage door`.

Save, then use **Test the connection**. Zones and relays are created as devices once you add them in Gladys.

## Usage

- **Panel device**: armed away, armed home, ready, alarm sounding, fire alarm, AC power, battery low, chime.
- **Zones**: open/closed. The panel only reports open zones, so a zone closes when the panel is ready again, or 30 seconds after its last report.
- **Relays**: state reported by the relay expansion boards.

All devices are read-only on purpose: a "turn everything off" can never disarm your house. Arm and disarm from a scene or from the widget.

## Scenes and dashboards

Triggers: **Alarm mode changed** (filter by new mode), **Alarm triggered**, **Fire alarm**, **Zone opened** (filter by zone), **Power trouble** (AC lost or battery low), **AlarmDecoder offline**.

Action: **Set the alarm mode** (disarm, arm home, arm away, arm night on Honeywell). Its `sent` output tells whether the command was sent. Disarming needs the alarm code.

Widget: **Alarm status** shows connection, mode, readiness, alarm, fire, power and open zones. The option _Show arm and disarm buttons_ is off by default: enable it only on dashboards that nobody else can reach.

## Limits

DSC night mode and wireless (RFX) zones are not supported yet.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-alarmdecoder/issues).
