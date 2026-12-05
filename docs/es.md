# AlarmDecoder

Centrales DSC y Honeywell con AlarmDecoder: armar, desarmar, zonas y relés

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **AlarmDecoder** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Requisitos

Un [AlarmDecoder](https://www.alarmdecoder.com) (AD2PI, AD2USB o AD2SERIAL) conectado a su central Honeywell/Ademco Vista o DSC y accesible en su red local mediante **ser2sock** (puerto 10000 por defecto). Todo es local: sin nube ni cuenta.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección del AlarmDecoder** y **Puerto**: donde escucha ser2sock.
- **Tipo de central**: Honeywell / Ademco o DSC.
- **Código de alarma**: se teclea en el teclado virtual para armar y desarmar. Gladys lo guarda y nunca se escribe en los registros.
- **Zonas**: `número=Nombre` separados por comas, con `:opening` (por defecto), `:motion` o `:presence` opcionales. Ejemplo: `1=Puerta, 2=Vestíbulo:motion`.
- **Relés**: `dirección:canal=Nombre` separados por comas. Ejemplo: `12:1=Puerta del garaje`.

Guarde y use **Probar la conexión**. Las zonas y los relés se convierten en dispositivos al añadirlos en Gladys.

## Uso

- **Dispositivo central**: armada fuera, armada casa, lista, alarma activa, incendio, red eléctrica, batería baja, timbre.
- **Zonas**: abierta/cerrada. La central solo informa de las zonas abiertas: una zona se cierra cuando la central vuelve a estar lista, o 30 segundos después de su último aviso.
- **Relés**: estado que comunican las tarjetas de expansión de relés.

Todos los dispositivos son de solo lectura a propósito: un «apagar todo» nunca puede desarmar su casa. Arme y desarme desde una escena o desde el widget.

## Escenas y paneles

Disparadores: **Modo de alarma cambiado** (filtro por nuevo modo), **Alarma activada**, **Alarma de incendio**, **Zona abierta** (filtro por zona), **Problema de energía** (pérdida de red o batería baja), **AlarmDecoder sin conexión**.

Acción: **Definir el modo de alarma** (desarmar, armar casa, armar fuera, armar noche en Honeywell). La salida `sent` indica si se envió el comando. Desarmar requiere el código de alarma.

Widget: **Estado de la alarma** muestra conexión, modo, disponibilidad, alarma, incendio, energía y zonas abiertas. La opción _Mostrar botones de armar y desarmar_ está desactivada por defecto: actívela solo en paneles a los que nadie más acceda.

## Límites

El modo noche de DSC y las zonas inalámbricas (RFX) aún no son compatibles.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-alarmdecoder/issues).
