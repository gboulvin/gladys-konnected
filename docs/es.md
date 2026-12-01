# Konnected

Reutilizar los sensores cableados de una alarma antigua

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Konnected** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La integración habla **en local** con su central Konnected (Alarm Panel, Alarm Panel Pro o placa ESP8266): sin nube ni cuenta.

- **Dirección / puerto de la central**: la IP de la central en su red (asígnele una fija en el router) y su puerto HTTP.
- **Token de acceso**: solo si su central lo exige.
- **Firmware de la central**: _Zonas_ para Alarm Panel y Pro, _Pines_ para placas antiguas.
- **Zonas de sensores**: pares `zona:tipo` separados por comas, p. ej. `1:door, 2:window, 3:motion`. Tipos: `door`, `window`, `motion`, `smoke`, `leak`.
- **Zonas de salida**: zonas con sirena o relé, p. ej. `alarm, out`.
- **Intervalo de lectura**: cada cuánto se lee la central (de 2 a 60 s, 5 por defecto).

Use **Probar la conexión** para comprobar la dirección y después la pestaña **Descubrimiento** para añadir los dispositivos.

## Uso

Cada zona de sensor se convierte en un sensor binario (1 = activado: contacto abierto, movimiento, humo, fuga). Cada salida se convierte en un interruptor. Los estados se leen cada pocos segundos y se guardan en el historial.

## Escenas y paneles

- **Disparadores**: _Zona activada_, _Zona restablecida_ (filtro por sensor o tipo; variables `zone` y `type`) y _Central inaccesible_.
- **Acciones**: _Controlar una salida_ (sirena o relé, encendido o apagado) y _Leer la central ahora_.
- **Widget** _Zonas de la alarma_: conexión de la central, zonas activadas, estado en vivo de cada sensor y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-konnected/issues).
