// Sacar este iPhone de APNs. En su propio módulo porque lo carga `lib/auth-context.tsx`, que va en todas las páginas:
// así la web no arrastra el resto del puente (puente.ts).

import { esNativoSegun, plataformaSegun } from './plataforma.ts';

interface PluginAvisosAndroid { disponible(): Promise<{ disponible: boolean }> }
let avisosAndroid: PluginAvisosAndroid | null = null;

/**
 * ¿La APK lleva Firebase? Sin el plugin (una APK vieja), no. El plugin se usa aquí dentro y nunca se devuelve desde
 * una función `async` (ver «Plugins propios de la app» en puente.ts).
 */
export async function hayFirebaseEnAndroid(): Promise<boolean> {
  try {
    const { registerPlugin } = await import('@capacitor/core');
    avisosAndroid ??= registerPlugin<PluginAvisosAndroid>('CentraAvisos');
    return (await avisosAndroid.disponible())?.disponible === true;
  } catch {
    return false;
  }
}

/**
 * Este aparato deja de recibir push, sin depender de la red ni del servidor (solo afecta a este
 * iPhone). El siguiente `registrarPushNativo` lo vuelve a apuntar. Nunca lanza: dice si lo consiguió.
 */
export async function quitarPushNativo(): Promise<boolean> {
  if (typeof window === 'undefined' || !esNativoSegun((window as unknown as { Capacitor?: unknown }).Capacitor)) return false;
  // Una APK sin Firebase no está registrada en ningún lado, y tocar el plugin ahí puede tumbar la app (ver registrarPushNativo).
  if (plataformaSegun((window as unknown as { Capacitor?: unknown }).Capacitor) === 'android' && !(await hayFirebaseEnAndroid())) return true;
  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    await PushNotifications.unregister();
    return true;
  } catch {
    return false; // cerrar sesión no puede depender de esto
  }
}
