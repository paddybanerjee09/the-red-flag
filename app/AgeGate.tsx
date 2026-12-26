import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

type Props = {
  onBack: () => void;
} & ({ restricted: true } | { restricted: false; onAccept: () => void; onDecline: () => void });

export function AgeGate(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // Do not default a keyboard user to either age declaration.
    heading.current?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className="age-gate" aria-labelledby="age-title" onCancel={event => {
      event.preventDefault();
      props.onBack();
    }}>
      <h2 id="age-title" ref={heading} tabIndex={-1}>
        {props.restricted ? "Photo submission is restricted to adults." : <>Are you <em>18 or older?</em></>}
      </h2>
      {props.restricted ? (
        <button type="button" className="pill" onClick={props.onBack}>Return home <ArrowRight aria-hidden /></button>
      ) : (
        <>
          <button type="button" className="pill" onClick={props.onAccept}>I’m 18 or older <ArrowRight aria-hidden /></button>
          <button type="button" className="pill underage" onClick={props.onDecline}>I’m under 18</button>
          <button type="button" className="back" onClick={props.onBack}><ArrowLeft size={18} aria-hidden /> Back</button>
        </>
      )}
    </dialog>
  );
}
