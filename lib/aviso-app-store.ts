// El aviso del panel «Descarga Centra en la App Store para tus alumnas» (9-dic-2026).
// En Centra anuncia la app de Android en Google Play (components/avisos/aviso-app-store.tsx).
//
// Lo ven quienes hablan con las alumnas (propietaria y gerencia) y se va para siempre al cerrarlo, en ese
// navegador. No es un dato del estudio ni de la cuenta: no escribe nada en la base de datos.

export const CLAVE_AVISO_APP_STORE = 'tentare.aviso-app-store.v1';

export function debeVerAvisoAppStore(rol: string | null | undefined, descartado: boolean): boolean {
  return !descartado && (rol === 'PROPIETARIO' || rol === 'MANAGER');
}
