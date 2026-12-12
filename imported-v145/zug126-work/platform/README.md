# V146 Platform / KI-Agenten

## Provider-Schnittstelle

`agent-provider.js` ist ausschliesslich serverseitig zu laden. Die erste Provider-Implementierung verwendet die OpenAI Responses API. Der Browser und das itch.io-HTML5-ZIP erhalten niemals den API-Schlüssel.

Erforderliche Runtime-Umgebungsvariablen:

- `AI_PROVIDER=openai`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`

Der Provider-Status gibt nur Provider, Modell und `configured` zurück. Schlüsselwerte werden weder zurückgegeben noch protokolliert. Provider-Endpunkt und Provider-Auswahl sind fest allowlisted; freie URLs aus Client-Eingaben werden nicht akzeptiert.

## GitHub Secrets und Deployment-Grenze

Die Repository-Administration muss die benötigten Werte als GitHub Actions Secrets bzw. Environment Secrets hinterlegen und sie nur an einen vertrauenswürdigen serverseitigen Deployment-/Runtime-Dienst übergeben. GitHub Secrets sind keine Laufzeit-Geheimnisse für eine statische itch.io-Seite. Ein Secret darf nicht in `index.html`, JavaScript-Bundles, Release-ZIPs, Artefakte oder Logs geschrieben werden.

Im aktuellen Repository ist noch kein produktiver Agenten-Backend-Host mit diesen Runtime-Secrets verbunden. Deshalb meldet das Control Center den Agentenstatus als nicht verbunden. Die Schnittstelle ist vorbereitet und getestet; eine echte Provider-Anfrage ist erst nach Einrichtung des Backends und der Secrets möglich.

## Control Center

- Aufgaben werden lokal in der vorhandenen IndexedDB-Auditdatenbank gespeichert; bei nicht verfügbarer IndexedDB wird der bereits vorhandene Memory-Fallback verwendet.
- NE-003-Status und Gebäudeanzahl stammen aus dem realen V141-Read-only-Adapter.
- Monitoring zeigt die lokal gesammelten Browser-Messwerte aus der vorhandenen Telemetrie.
- Prüfberichte und Originaldaten bleiben getrennt; automatische Reparaturen und Szenenintegration bleiben deaktiviert.

## Tests

`node platform/agent-provider.test.js`

Die Tests verwenden ausschliesslich einen Fake-Fetch und einen Dummy-Schlüssel. Sie senden keine Anfrage an einen externen Provider.
