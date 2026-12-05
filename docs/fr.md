# AlarmDecoder

Centrales DSC et Honeywell via AlarmDecoder : armer, désarmer, zones, relais

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **AlarmDecoder** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Prérequis

Un [AlarmDecoder](https://www.alarmdecoder.com) (AD2PI, AD2USB ou AD2SERIAL) branché sur votre centrale Honeywell/Ademco Vista ou DSC, joignable sur votre réseau local via **ser2sock** (port 10000 par défaut). Tout reste local : pas de cloud, pas de compte.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse de l'AlarmDecoder** et **Port** : là où écoute ser2sock.
- **Type de centrale** : Honeywell / Ademco ou DSC.
- **Code d'alarme** : saisi sur le clavier virtuel pour armer et désarmer. Gladys le stocke, il n'est jamais écrit dans les logs.
- **Zones** : `numéro=Nom` séparés par des virgules, avec en option `:opening` (défaut), `:motion` ou `:presence`. Exemple : `1=Porte d'entrée, 2=Hall:motion`.
- **Relais** : `adresse:canal=Nom` séparés par des virgules. Exemple : `12:1=Porte de garage`.

Enregistrez, puis utilisez **Tester la connexion**. Zones et relais deviennent des appareils une fois ajoutés dans Gladys.

## Utilisation

- **Appareil centrale** : armé absent, armé présent, prêt, alarme en cours, incendie, alimentation secteur, pile faible, carillon.
- **Zones** : ouverte/fermée. La centrale ne signale que les zones ouvertes : une zone se referme quand la centrale est de nouveau prête, ou 30 secondes après son dernier signalement.
- **Relais** : état rapporté par les cartes d'extension de relais.

Tous les appareils sont en lecture seule volontairement : un « tout éteindre » ne peut jamais désarmer votre maison. Armez et désarmez depuis une scène ou depuis le widget.

## Scènes et tableaux de bord

Déclencheurs : **Mode de l'alarme modifié** (filtre par nouveau mode), **Alarme déclenchée**, **Alarme incendie**, **Zone ouverte** (filtre par zone), **Problème d'alimentation** (secteur perdu ou batterie faible), **AlarmDecoder hors ligne**.

Action : **Définir le mode de l'alarme** (désarmer, armer présent, armer absent, armer nuit sur Honeywell). La sortie `sent` indique si la commande a été envoyée. Le désarmement exige le code d'alarme.

Widget : **État de l'alarme** montre la connexion, le mode, la disponibilité, l'alarme, l'incendie, l'alimentation et les zones ouvertes. L'option _Afficher les boutons armer et désarmer_ est désactivée par défaut : ne l'activez que sur un tableau de bord inaccessible aux autres.

## Limites

Le mode nuit DSC et les zones sans fil (RFX) ne sont pas encore pris en charge.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-alarmdecoder/issues).
