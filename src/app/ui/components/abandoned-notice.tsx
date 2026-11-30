import { Lock } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/app/ui/components/ui/alert";

// EP-01: aviso para quien salió del proceso de compra y volvió a entrar sin pagar.
export function AbandonedNotice({ seats }: { seats: string[] }) {
  const list = seats.join(", ");
  return (
    <Alert variant="destructive" className="mt-6" role="alert">
      <Lock aria-hidden="true" />
      <AlertTitle>Saliste del proceso de compra</AlertTitle>
      <AlertDescription>
        {`Tus asientos ${list} quedaron bloqueados. Ya no puedes continuar la compra ni quitarlos, y nadie más puede elegirlos.`}
      </AlertDescription>
    </Alert>
  );
}
