
"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, FocusEvent, FormEvent } from "react";
import Link from "next/link";
import { Check, ChevronDown, X } from "lucide-react";

import { submitContact } from "@/actions/contact_submission";
import CustomSelect from "@/app/components/custom_select";
import { useToast } from "@/app/components/toast/use_toast";

const SPECIALITIES = [
  { code: "ARQ", name: "Arquitectura" },
  { code: "ENG", name: "Engenharia" },
  { code: "CON", name: "Construção" },
  { code: "FIS", name: "Fiscalização" },
  { code: "CNS", name: "Consultoria" },
] as const;

const MAX_IMAGE_SIZE = 3 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

export default function Contact() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageName, setImageName] = useState("");
  const [selectedSpecialities, setSelectedSpecialities] = useState<string[]>([]);
  const [specialitiesOpen, setSpecialitiesOpen] = useState(false);

  const imageInput = useRef<HTMLInputElement>(null);
  const specialitiesRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  const fieldClass = "flex min-w-0 flex-col gap-2";

  const labelClass =
    "block text-xs font-medium tracking-wide text-[#F7F7F5]/75";

  const inputClass =
    "block h-11 w-full min-w-0 rounded-sm border border-white/20 bg-[#07365F] px-3 py-2 text-sm text-[#F7F7F5] outline-none transition-colors duration-200 placeholder:text-[#AAB4BE]/50 focus:border-[#BD9655] focus:ring-1 focus:ring-[#BD9655]/25 disabled:cursor-not-allowed disabled:opacity-50";

  const contactLinkClass =
    "block w-fit text-sm text-[#F7F7F5]/85 transition-colors duration-300 hover:text-[#D7B477] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7B477]";

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    setImageName(file?.name || "");
    setStatus("");

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setStatus("Seleccione uma imagem PNG, JPEG ou WebP.");
      event.target.value = "";
      setImageName("");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setStatus("A imagem deve ter até 3 MB.");
      event.target.value = "";
      setImageName("");
    }
  }

  function handleSpecialityChange(code: string) {
    setSelectedSpecialities((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code]
    );

    setStatus("");
  }

  function handleSpecialitiesBlur(event: FocusEvent<HTMLDivElement>) {
    const nextTarget = event.relatedTarget;

    if (
      nextTarget instanceof Node &&
      specialitiesRef.current?.contains(nextTarget)
    ) {
      return;
    }

    setSpecialitiesOpen(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    const form = event.currentTarget;
    const file = imageInput.current?.files?.[0];

    if (selectedSpecialities.length === 0) {
      setStatus("Seleccione pelo menos uma área de intervenção.");
      return;
    }

    setBusy(true);
    setStatus("");

    try {
      if (file && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
        throw new Error("Seleccione uma imagem PNG, JPEG ou WebP.");
      }

      if (file && file.size > MAX_IMAGE_SIZE) {
        throw new Error("A imagem deve ter até 3 MB.");
      }

      // Hidden inputs already add all selected specialities.
      const formData = new FormData(form);

      const result = await submitContact(formData);

      if (!result.success) {
        throw new Error(
          result.error || "Não foi possível enviar o pedido."
        );
      }

      toast.success(
        result.message ||
          "Pedido enviado com sucesso! Entraremos em contacto consigo em breve."
      );

      form.reset();
      setImageName("");
      setSelectedSpecialities([]);
      setSpecialitiesOpen(false);
      setStatus("");

      if (imageInput.current) {
        imageInput.current.value = "";
      }
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar. Tente novamente."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="contacto"
      aria-labelledby="contact-title"
      className="relative isolate overflow-hidden bg-[#002950] pt-32 pb-12 text-[#F7F7F5] sm:pt-36 sm:pb-14"
    >
      {/* Architectural background grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.08]
          [background-image:linear-gradient(to_right,rgba(247,247,245,0.2)_1px,transparent_1px),linear-gradient(to_bottom,rgba(247,247,245,0.2)_1px,transparent_1px)]
          [background-size:64px_64px]
          [mask-image:radial-gradient(ellipse_at_center,black_15%,transparent_85%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Heading */}
        <p className="mb-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7B477]">
          <span
            className="h-px w-7 bg-[#BD9655]"
            aria-hidden="true"
          />
          Vamos conversar
        </p>

        <h2
          id="contact-title"
          className="mt-4 max-w-2xl text-[clamp(1.75rem,3.5vw,3rem)] font-bold uppercase leading-[1.05] tracking-[-0.035em] text-[#F7F7F5]"
        >
          O seu próximo projecto{" "}
          <em className="not-italic text-[#D7B477]">
            começa aqui.
          </em>
        </h2>

        {/* Main content */}
        <div className="mt-12 grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(220px,0.65fr)] lg:gap-16 xl:gap-20">
          {/* Form */}
          <form
            className="min-w-0"
            onSubmit={handleSubmit}
            noValidate
          >
            <h3 className="mb-7 text-lg font-medium tracking-tight text-[#F7F7F5]">
              Peça um orçamento
            </h3>

            {/* Name, email, phone and urgency */}
            <div className="grid grid-cols-1 items-start gap-x-5 gap-y-6 sm:grid-cols-2">
              {/* Name */}
              <div className={fieldClass}>
                <label htmlFor="contact-name" className={labelClass}>
                  Nome *
                </label>

                <input
                  id="contact-name"
                  className={inputClass}
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  disabled={busy}
                />
              </div>

              {/* Email */}
              <div className={fieldClass}>
                <label htmlFor="contact-email" className={labelClass}>
                  Email (opcional)
                </label>

                <input
                  id="contact-email"
                  className={inputClass}
                  name="email"
                  type="email"
                  maxLength={200}
                  autoComplete="email"
                  disabled={busy}
                />
              </div>

              {/* Phone */}
              <div className={fieldClass}>
                <label htmlFor="contact-phone" className={labelClass}>
                  Telefone *
                </label>

                <input
                  id="contact-phone"
                  className={inputClass}
                  name="phone"
                  type="tel"
                  required
                  minLength={6}
                  maxLength={30}
                  autoComplete="tel"
                  disabled={busy}
                />
              </div>

              {/* Urgency */}
              <div className={fieldClass}>
                <label htmlFor="contact-urgency" className={labelClass}>
                  Prazo previsto (opcional)
                </label>

                <CustomSelect
                  id="contact-urgency"
                  name="urgency"
                  defaultValue=""
                  disabled={busy}
                >
                  <option value="" className="text-black">
                    Ainda por definir
                  </option>
                  <option value="Imediata" className="text-black">
                    O mais breve possível
                  </option>
                  <option value="Até 1 mês" className="text-black">
                    Nos próximos 30 dias
                  </option>
                  <option value="1 a 3 meses" className="text-black">
                    Dentro de 1 a 3 meses
                  </option>
                </CustomSelect>
              </div>

              {/* Specialities */}
              <div
                ref={specialitiesRef}
                onBlur={handleSpecialitiesBlur}
                className="relative min-w-0 sm:col-span-2"
              >
                <label className={labelClass}>
                  Áreas de intervenção *
                </label>

                <p className="mt-2 text-xs leading-5 text-[#AAB4BE]">
                  Seleccione uma ou mais áreas relacionadas com o seu
                  projecto.
                </p>

                {/* Dropdown trigger */}
                <button
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={specialitiesOpen}
                  aria-controls="contact-specialities-list"
                  disabled={busy}
                  onClick={() =>
                    setSpecialitiesOpen((current) => !current)
                  }
                  className={`${inputClass} mt-2 flex items-center justify-between gap-3 text-left`}
                >
                  <span
                    className={
                      selectedSpecialities.length
                        ? "text-[#F7F7F5]"
                        : "text-[#AAB4BE]/70"
                    }
                  >
                    {selectedSpecialities.length > 0
                      ? `${selectedSpecialities.length} ${
                          selectedSpecialities.length === 1
                            ? "área seleccionada"
                            : "áreas seleccionadas"
                        }`
                      : "Seleccione as áreas de intervenção"}
                  </span>

                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`shrink-0 text-[#D7B477] transition-transform duration-200 ${
                      specialitiesOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Dropdown options */}
                {specialitiesOpen && (
                  <div
                    id="contact-specialities-list"
                    aria-label="Áreas de intervenção disponíveis"
                    className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-sm border border-white/15 bg-[#07365F] shadow-xl"
                  >
                    {SPECIALITIES.map((speciality) => {
                      const checked = selectedSpecialities.includes(
                        speciality.code
                      );

                      return (
                        <button
                          key={speciality.code}
                          type="button"
                          aria-pressed={checked}
                          disabled={busy}
                          onClick={() =>
                            handleSpecialityChange(speciality.code)
                          }
                          className="flex min-h-11 w-full items-center gap-3 border-b border-white/10 px-4 py-3 text-left text-sm text-[#F7F7F5] transition-colors last:border-b-0 hover:bg-white/5 focus-visible:bg-white/10 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span
                            aria-hidden="true"
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                              checked
                                ? "border-[#BD9655] bg-[#BD9655] text-[#051221]"
                                : "border-white/35"
                            }`}
                          >
                            {checked && <Check size={12} />}
                          </span>

                          <span className="flex-1">
                            {speciality.name}
                          </span>

                          <span className="font-mono text-[10px] tracking-wide text-[#AAB4BE]">
                            {speciality.code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Selected tags */}
                {selectedSpecialities.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedSpecialities.map((code) => {
                      const speciality = SPECIALITIES.find(
                        (item) => item.code === code
                      );

                      if (!speciality) return null;

                      return (
                        <span
                          key={code}
                          className="inline-flex items-center gap-2 rounded-sm border border-[#BD9655]/40 bg-[#BD9655]/10 px-3 py-1.5 text-xs text-[#F7F7F5]"
                        >
                          {speciality.name}

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleSpecialityChange(code)
                            }
                            aria-label={`Remover ${speciality.name}`}
                            className="text-[#D7B477] transition-colors hover:text-white disabled:opacity-50"
                          >
                            <X size={13} />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* FormData values */}
                {selectedSpecialities.map((code) => (
                  <input
                    key={code}
                    type="hidden"
                    name="specialities"
                    value={code}
                  />
                ))}

                <p className="mt-2 text-xs text-[#AAB4BE]">
                  {selectedSpecialities.length === 0
                    ? "Nenhuma área seleccionada."
                    : `${selectedSpecialities.length} ${
                        selectedSpecialities.length === 1
                          ? "área seleccionada"
                          : "áreas seleccionadas"
                      }.`}
                </p>
              </div>

              {/* Optional image */}
              <div className="flex min-w-0 flex-col gap-2 sm:col-span-2">
                <label htmlFor="contact-image" className={labelClass}>
                  Imagem opcional
                </label>

                <input
                  ref={imageInput}
                  id="contact-image"
                  name="image"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  disabled={busy}
                  onChange={handleImageChange}
                />

                <button
                  type="button"
                  className="flex h-11 w-full min-w-0 items-center gap-2 rounded-sm border border-dashed border-white/20 bg-[#07365F] px-3 text-left text-sm text-[#AAB4BE] transition-colors duration-200 hover:border-[#BD9655] hover:text-[#D7B477] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D7B477] disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={
                    imageName
                      ? `Alterar imagem: ${imageName}`
                      : "Escolher imagem opcional"
                  }
                  disabled={busy}
                  onClick={() => imageInput.current?.click()}
                >
                  <span className="shrink-0 text-[#D7B477]">+</span>

                  <span className="truncate">
                    {imageName || "Escolher imagem"}
                  </span>
                </button>

                <p className="text-[11px] text-[#AAB4BE]">
                  PNG, JPEG ou WebP. Máximo 3 MB.
                </p>
              </div>
            </div>

            {/* Message */}
            <div className={`${fieldClass} mt-6`}>
              <label htmlFor="contact-message" className={labelClass}>
                Mensagem (opcional)
              </label>

              <textarea
                id="contact-message"
                className="block min-h-28 w-full resize-y rounded-sm border border-white/15 bg-[#07365F] px-3 py-3 text-sm text-[#F7F7F5] outline-none transition-colors duration-200 placeholder:text-[#AAB4BE]/50 focus:border-[#BD9655] focus:ring-1 focus:ring-[#BD9655]/25 disabled:cursor-not-allowed disabled:opacity-50"
                name="message"
                rows={3}
                maxLength={4000}
                disabled={busy}
                placeholder="Descreva brevemente o que pretende desenvolver..."
              />
            </div>

            {/* Submit */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center bg-[#BD9655] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#051221] transition-colors duration-300 hover:bg-[#D7B477] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7B477] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={busy}
              >
                {busy ? "A enviar…" : "Enviar pedido →"}
              </button>

              <p
                className="text-xs text-red-200"
                role="alert"
                aria-live="polite"
              >
                {status}
              </p>
            </div>
          </form>

          {/* Contact information */}
          <aside className="grid min-w-0 gap-y-2 border-t border-white/15 pt-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="mb-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D7B477]">
              <span
                className="h-px w-6 bg-[#BD9655]"
                aria-hidden="true"
              />
              Contactos
            </p>

            <h3 className="mb-9 max-w-[18ch] text-xl font-medium leading-snug tracking-tight text-[#F7F7F5] sm:text-2xl">
              Estamos disponíveis para conversar.
            </h3>

            <div className="grid gap-9">
              {/* Telephone */}
              <div className="grid gap-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D7B477]">
                  Telefone
                </span>

                <div className="grid gap-3">
                  <Link
                    href="tel:+244947803610"
                    className={contactLinkClass}
                  >
                    +244 947 803 610
                  </Link>

                  <Link
                    href="tel:+244947804186"
                    className={contactLinkClass}
                  >
                    +244 947 804 186
                  </Link>
                </div>
              </div>

              {/* Email */}
              <div className="grid gap-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D7B477]">
                  Email
                </span>

                <Link
                  href="mailto:geral@prosota.ao"
                  className={contactLinkClass}
                >
                  geral@prosota.ao
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
