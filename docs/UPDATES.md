# Actualizaciones de Mimik (Android fuera de Google Play)

Mimik incluye un sistema ligero de notificaciones de actualización pensado para distribuir el APK directamente desde el repositorio público [`robertbetancourt/Mimik-Releases`](https://github.com/robertbetancourt/Mimik-Releases), sin exponer el código fuente y sin pedir permisos extra de instalación (`REQUEST_INSTALL_PACKAGES`).

## Cómo funciona

1. **Lectura nativa de versión**: `src/features/updates/appVersion.ts` lee `versionName` y `versionCode` directamente del sistema operativo usando `expo-application` (con respaldo a `app.json` en Expo Go/pruebas).
2. **Consulta segura (`https://` obligatorio)**:
   - Por defecto consulta `https://raw.githubusercontent.com/robertbetancourt/Mimik-Releases/main/version.json`.
   - También soporta el formato de GitHub Releases (`/releases/latest`) si se cambia la URL del feed.
   - Se puede sobreescribir en tiempo de compilación con la variable `EXPO_PUBLIC_UPDATE_FEED_URL=https://...` (o `expo.extra.updateFeedUrl` en `app.json`).
   - Cualquier URL que no use `https://` (como `http://`, `file://`, `javascript:` o `intent://`) es rechazada tanto en el servicio como antes de abrir el navegador. Además, el plugin `plugins/withHttpsOnly.js` fija `android:usesCleartextTraffic="false"` en el `AndroidManifest.xml`.
3. **Flujo para el usuario**:
   - Al abrir la app se revisa en silencio (sin mostrar errores si no hay conexión).
   - Si el `versionCode` remoto es mayor al instalado (y el usuario no omitió esa versión), se muestra un modal con las novedades y los botones **Descargar actualización**, **Más tarde** y **Omitir esta versión**.
   - Desde **Ajustes → Actualizaciones** se puede buscar manualmente en cualquier momento y ver la versión instalada real (`vX.Y.Z (N)`).

## Cómo publicar una nueva versión

### 1. Subir la versión en el repositorio de Mimik

Actualiza ambos archivos antes de compilar:

- `app.json`:
  - `expo.version`: nueva versión visible (ej. `"1.5.0"`).
  - `expo.android.versionCode`: incrementa el entero en `+1` (ej. `5` → `6`).
- `package.json`:
  - `version`: misma versión visible (`"1.5.0"`).

> **Importante:** Android y el sistema de actualizaciones comparan `versionCode` como número entero. Siempre debe ser estrictamente mayor que el de la versión anterior.

### 2. Verificar tipos y pruebas

```bash
npm run typecheck
npm test
```

### 3. Compilar el APK de producción (`arm64-v8a`)

**Opción A — Con EAS (recomendado si quieres mantener la firma remota de producción de EAS):**

```bash
npx eas-cli@latest build --platform android --profile production-apk
```

**Opción B — Compilación local con Gradle (`arm64-v8a`):**

```bash
npx expo prebuild --platform android --clean
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

> **Nota sobre la firma:** Mantén siempre el mismo keystore de producción entre versiones para que Android permita actualizar encima sin desinstalar. Nunca subas archivos `*.jks`, `*.keystore`, `*.p12`, `*.pem` ni `.env*` al repositorio.

### 4. Verificar el APK compilado

```bash
apksigner verify --verbose --print-certs Mimik-arm64.apk
aapt2 dump badging Mimik-arm64.apk | grep -E "^package:|^application-debuggable|^native-code:"
```

Confirma que:
- La firma es válida y corresponde a tu certificado de release.
- No aparece `application-debuggable`.
- `versionCode` y `versionName` coinciden con `app.json`.

### 5. Publicar en `Mimik-Releases`

En el repositorio público `robertbetancourt/Mimik-Releases`:

1. Reemplaza `releases/Mimik-arm64.apk` con el nuevo APK compilado.
2. Actualiza `version.json`:

```json
{
  "versionCode": 6,
  "versionName": "1.5.0",
  "notesEs": "Resumen de mejoras en español.",
  "notesEn": "Summary of improvements in English.",
  "apkUrl": "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk"
}
```

3. Haz commit y push a `main`. Todos los usuarios con una versión anterior recibirán el aviso automáticamente al abrir Mimik.
