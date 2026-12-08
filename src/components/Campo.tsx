import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

interface Base {
  label: string;
  error?: string;
  ayuda?: string;
  opcional?: boolean;
}

type PropsInput = Base & InputHTMLAttributes<HTMLInputElement> & { multilinea?: false };
type PropsTextarea = Base & TextareaHTMLAttributes<HTMLTextAreaElement> & { multilinea: true };

/** Campo de formulario con label, ayuda y error accesibles. */
export function Campo(props: PropsInput | PropsTextarea) {
  const { label, error, ayuda, opcional, multilinea, ...resto } = props;
  const id = useId();
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describedBy = [idAyuda, idError].filter(Boolean).join(" ") || undefined;
  const comunes = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: "campo-input",
  };

  return (
    <div>
      <label htmlFor={id} className="campo-label">
        {label}
        {opcional && <span className="ml-1.5 font-normal text-tinta-suave">(opcional)</span>}
      </label>
      {multilinea ? (
        <textarea
          rows={4}
          {...comunes}
          {...(resto as TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input {...comunes} {...(resto as InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {ayuda && (
        <p id={idAyuda} className="mt-1.5 text-sm text-tinta-suave">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className="campo-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Campo trampa para bots: invisible para personas y lectores de pantalla. */
export function Honeypot({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        No completes este campo
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
