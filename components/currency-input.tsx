"use client";

import { useRef, type InputHTMLAttributes } from "react";
import { formatRupiahInput, rupiahInputDigits } from "@/lib/utils";

type CurrencyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "defaultValue" | "name" | "onChange" | "onInput" | "type" | "value"> & {
  name: string;
  defaultValue?: string | number | null;
};

export function CurrencyInput({name,defaultValue,className="input",placeholder="Contoh: 1.000.000",...props}:CurrencyInputProps){
  const hiddenRef=useRef<HTMLInputElement>(null);
  const initialValue=rupiahInputDigits(defaultValue);
  return <>
    <input
      {...props}
      className={className}
      type="text"
      inputMode="numeric"
      pattern="[0-9.]*"
      autoComplete="off"
      placeholder={placeholder}
      defaultValue={formatRupiahInput(initialValue)}
      onInput={(event)=>{
        const digits=rupiahInputDigits(event.currentTarget.value);
        event.currentTarget.value=formatRupiahInput(digits);
        if(hiddenRef.current)hiddenRef.current.value=digits;
      }}
    />
    <input ref={hiddenRef} type="hidden" name={name} defaultValue={initialValue}/>
  </>;
}
