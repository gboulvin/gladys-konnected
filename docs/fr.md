# Konnected

Réutiliser les capteurs filaires d'une ancienne alarme

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Konnected** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

L'intégration dialogue **en local** avec votre panneau Konnected (Alarm Panel, Alarm Panel Pro ou carte ESP8266) : pas de cloud, pas de compte.

- **Adresse / port du panneau** : l'adresse IP du panneau sur votre réseau (donnez-lui une adresse fixe dans votre box) et son port HTTP.
- **Jeton d'accès** : seulement si votre panneau en exige un.
- **Micrologiciel du panneau** : _Zones_ pour l'Alarm Panel et le Pro, _Broches_ pour les anciennes cartes.
- **Zones des capteurs** : paires `zone:type` séparées par des virgules, par ex. `1:door, 2:window, 3:motion`. Types : `door`, `window`, `motion`, `smoke`, `leak`.
- **Zones de sortie** : zones reliées à une sirène ou un relais, par ex. `alarm, out`.
- **Intervalle de lecture** : fréquence de lecture du panneau (2 à 60 s, 5 par défaut).

Utilisez **Tester la connexion** pour vérifier l'adresse, puis l'onglet **Découverte** pour ajouter les appareils.

## Utilisation

Chaque zone de capteur devient un capteur binaire (1 = déclenché : contact ouvert, mouvement, fumée, fuite). Chaque sortie devient un interrupteur. Les états sont lus toutes les quelques secondes et conservés dans l'historique.

## Scènes et tableaux de bord

- **Déclencheurs** : _Zone déclenchée_, _Zone rétablie_ (filtre par capteur ou type ; variables `zone` et `type`) et _Panneau injoignable_.
- **Actions** : _Commander une sortie_ (sirène ou relais, allumé ou éteint) et _Lire le panneau maintenant_.
- **Widget** _Zones de l'alarme_ : connexion du panneau, zones déclenchées, état en direct de chaque capteur et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-konnected/issues).
