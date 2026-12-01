# 🚗 Monitor Vehicular CDMX & CAMe

Widget inteligente para **iOS** (Scriptable) diseñado para conductores de la **CDMX, Estado de México y Megalópolis (CAMe)**. Evalúa en tiempo real si tus vehículos circulan, detecta Contingencias Ambientales automáticamente y lleva el semáforo de tu verificación vehicular.

## ✨ Características Principales
* **Detección Automática de Contingencia Ambiental:** Consulta el portal oficial de la **CAMe** cada hora y activa alertas visuales y notificaciones push cuando se declara Fase I o Fase II.
* **Reglas Completas de Circulación:** Soporta hologramas **Exento, 00, 0, 1, 2 y Sin Holograma**, placas foráneas (incluyendo verificación voluntaria), autos eléctricos/híbridos, restricción sabatina (1º/3º y 2º/4º sábado) y suspensión automática en **días festivos oficiales**.
* **Semáforo de Verificación Vehicular:** Calcula tu bimestre correspondiente según el color de engomado, muestra los días restantes y permite marcar cuando ya verificaste.
* **Smart Sort y Cuenta Regresiva:** Ordena automáticamente arriba los autos restringidos hoy y muestra cuánto tiempo falta para volver a circular (`Libre en Xh Ym`).
* **Clima CDMX Integrado:** Incluye pronóstico actual, por horas y de los próximos 3 días.

## 📲 Instalación y Uso
1. Instala **[Scriptable](https://apps.apple.com/app/scriptable/id1405459188)** desde la App Store.
2. Descarga `Monitor_Vehicular_CDMX.js` e impórtalo en Scriptable.
3. Ejecuta el script para registrar tus vehículos (apodo, placa, motorización, estado y holograma).
4. Agrega el widget en tu pantalla de inicio en tamaño **Small, Medium, Large, Extra Large o Pantalla de Bloqueo**.

### 🎛️ Parámetros opcionales (`Parameter`)
* Escribe el **Apodo** o **Placa** de un auto para que ese widget muestre exclusivamente ese vehículo.
* Combina con temas visuales: `macos`, `midnight`, `oled`, `light`, `emerald`, `cyber` (Ej: `Camioneta, tema=oled`).
