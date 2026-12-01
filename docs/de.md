# Konnected

Verkabelte Sensoren einer alten Alarmanlage weiter nutzen

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Konnected** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration spricht **lokal** mit Ihrer Konnected-Zentrale (Alarm Panel, Alarm Panel Pro oder ESP8266-Board): keine Cloud, kein Konto.

- **Adresse / Port der Zentrale**: IP-Adresse der Zentrale in Ihrem Netzwerk (im Router fest vergeben) und ihr HTTP-Port.
- **Zugangstoken**: nur wenn Ihre Zentrale eines verlangt.
- **Firmware der Zentrale**: _Zonen_ für Alarm Panel und Pro, _Pins_ für ältere Boards.
- **Sensorzonen**: durch Komma getrennte `zone:typ`-Paare, z. B. `1:door, 2:window, 3:motion`. Typen: `door`, `window`, `motion`, `smoke`, `leak`.
- **Ausgangszonen**: Zonen mit Sirene oder Relais, z. B. `alarm, out`.
- **Leseintervall**: wie oft die Zentrale gelesen wird (2 bis 60 s, Standard 5).

Prüfen Sie die Adresse mit **Verbindung testen** und fügen Sie die Geräte dann im Reiter **Erkennung** hinzu.

## Verwendung

Jede Sensorzone wird ein binärer Sensor (1 = ausgelöst: offener Kontakt, Bewegung, Rauch, Leck). Jeder Ausgang wird ein Schalter. Die Zustände werden alle paar Sekunden gelesen und im Verlauf gespeichert.

## Szenen und Dashboards

- **Auslöser**: _Zone ausgelöst_, _Zone wiederhergestellt_ (Filter nach Sensor oder Typ; Variablen `zone` und `type`) und _Zentrale nicht erreichbar_.
- **Aktionen**: _Ausgang schalten_ (Sirene oder Relais, ein oder aus) und _Zentrale jetzt lesen_.
- **Widget** _Alarmzonen_: Verbindung der Zentrale, ausgelöste Zonen, Live-Zustand jedes Sensors und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-konnected/issues).
