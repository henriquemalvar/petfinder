"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AnnouncementPayload, PetGender, PetSize, PostType } from "@/lib/types";
import { StepProgress } from "@/components/post/StepProgress";
import { LocationPickerMap } from "@/components/map/LocationPickerMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CircleCheckBig, Heart, LocateFixed, PawPrint, Search, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { clientUpload } from "@/lib/client-api";
import { UploadTooLarge } from "@/lib/image-upload";

const VALID_POST_TYPES = new Set<PostType>(["LOST", "FOUND", "ADOPTION"]);

const ALLOWED_DROP_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function parseInitialPostType(raw: string | null): PostType {
  return raw && VALID_POST_TYPES.has(raw as PostType) ? (raw as PostType) : "LOST";
}

function parseCoord(raw: string, min: number, max: number): number | undefined {
  if (!raw.trim()) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return undefined;
  return parsed;
}

const STEPS = [
  "Passo 1: Tipo de anúncio",
  "Passo 2: Informações do pet",
  "Passo 3: Enviar fotos",
  "Passo 4: Localização",
  "Passo 5: Contato e alertas",
];

const typeOptions: { value: PostType; label: string; icon: LucideIcon }[] = [
  { value: "LOST", label: "Pet perdido", icon: Search },
  { value: "FOUND", label: "Pet encontrado", icon: PawPrint },
  { value: "ADOPTION", label: "Pet para adoção", icon: Heart },
];

const PET_STEP = 1;
const LOCATION_STEP = 3;

const fieldLabels: Record<string, string> = {
  "body.type": "Tipo de anúncio",
  "body.title": "Título",
  "body.content": "Conteúdo do anúncio",
  "body.whatsapp": "WhatsApp",
  "body.instagram": "Instagram",
  "body.pet.name": "Nome do pet",
  "body.pet.type": "Espécie",
  "body.pet.breed": "Raça",
  "body.pet.age": "Idade",
  "body.pet.gender": "Sexo",
  "body.pet.size": "Porte",
  "body.pet.description": "Descrição",
  "body.pet.image": "Foto",
  "body.pet.location": "Localização",
  "body.pet.latitude": "Latitude",
  "body.pet.longitude": "Longitude",
};

const requiredPetFields = [
  { name: "name", minLength: 2, step: PET_STEP },
  { name: "type", minLength: 2, step: PET_STEP },
  { name: "breed", minLength: 2, step: PET_STEP },
  { name: "age", minLength: 1, step: PET_STEP },
  { name: "description", minLength: 10, step: PET_STEP },
  { name: "location", minLength: 2, step: LOCATION_STEP },
] as const;

function describeRequirement(field: (typeof requiredPetFields)[number]) {
  const label = fieldLabels[`body.pet.${field.name}`];
  return field.minLength > 1
    ? `${label} (mínimo ${field.minLength} caracteres)`
    : label;
}

function pendingFieldsForStep(step: number, pet: AnnouncementPayload["pet"]) {
  return requiredPetFields
    .filter((field) => field.step === step)
    .filter((field) => (pet[field.name] ?? "").trim().length < field.minLength)
    .map(describeRequirement);
}

function labelForServerField(path: string) {
  return fieldLabels[path] ?? path.split(".").pop() ?? path;
}

function messageForFailedSubmit(body: {
  error?: string;
  errors?: { field: string; message: string }[];
}) {
  if (body.errors?.length) {
    const fields = body.errors.map((issue) => labelForServerField(issue.field));
    return `Revise: ${[...new Set(fields)].join(", ")}`;
  }
  return body.error ?? "Erro ao publicar";
}

function PostWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [createdPostId, setCreatedPostId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [form, setForm] = useState<AnnouncementPayload>({
    type: parseInitialPostType(searchParams.get("type")),
    pet: {
      name: "",
      type: "Cachorro",
      breed: "",
      age: "",
      gender: "MALE",
      size: "MEDIUM",
      description: "",
      castrated: false,
      vaccinated: false,
      location: "",
    },
    whatsapp: "",
    instagram: "",
    sharePhonePublicly: true,
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  function updatePet(field: string, value: unknown) {
    setForm((prev) => ({ ...prev, pet: { ...prev.pet, [field]: value } }));
  }

  const pendingFields = pendingFieldsForStep(step, form.pet);

  function goToNextStep() {
    if (uploading) {
      toast.info("Aguarde o envio da foto terminar.");
      return;
    }
    if (pendingFields.length > 0) {
      toast.error(`Preencha: ${pendingFields.join(", ")}`);
      return;
    }
    setStep((s) => s + 1);
  }

  async function processImageFile(file: File) {
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setUploading(true);
    try {
      const { url } = await clientUpload(file);
      updatePet("image", url);
      toast.success("Foto enviada!");
    } catch (error) {
      setImagePreview(null);
      updatePet("image", undefined);
      toast.error(
        error instanceof UploadTooLarge
          ? error.message
          : "Erro no upload. Continue sem foto ou tente novamente.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await processImageFile(file);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      toast.error("Seu navegador não suporta geolocalização.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        updatePet("latitude", lat);
        updatePet("longitude", lng);
        setLatInput(String(lat));
        setLngInput(String(lng));
        toast.success("Coordenadas preenchidas!");
        setLocating(false);
      },
      () => {
        toast.error("Não foi possível obter sua localização.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function handleSubmit() {
    if (uploading) {
      toast.info("Aguarde o envio da foto terminar.");
      return;
    }
    setLoading(true);
    try {
      const whatsappValue =
        form.sharePhonePublicly === false ? undefined : form.whatsapp?.trim() || undefined;
      const instagramValue = form.instagram?.trim() || undefined;
      const derivedPreference =
        form.sharePhonePublicly === false && instagramValue ? "INSTAGRAM" : undefined;
      const payload: AnnouncementPayload = {
        ...form,
        whatsapp: whatsappValue,
        instagram: instagramValue,
        ...(derivedPreference ? { contactPreference: derivedPreference } : {}),
      };
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(messageForFailedSubmit(body));
      }
      const created = (await res.json().catch(() => null)) as { id?: string } | null;
      setCreatedPostId(created?.id ?? null);
      setDone(true);
      toast.success("Anúncio publicado!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao publicar");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mb-4 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <CircleCheckBig className="h-8 w-8 text-primary" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-primary">Anúncio publicado!</h1>
        <p className="mt-4 text-muted-foreground">Seu anúncio já está visível para a comunidade.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {createdPostId && (
            <Button onClick={() => router.push(`/pets/${createdPostId}`)} className="rounded-xl">
              Ver meu anúncio
            </Button>
          )}
          <Button
            variant={createdPostId ? "outline" : "default"}
            onClick={() => router.push("/find-pets")}
            className="rounded-xl"
          >
            Ver anúncios
          </Button>
          <Button variant="outline" onClick={() => router.push("/")} className="rounded-xl">
            Voltar ao início
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <StepProgress currentStep={step + 1} label={STEPS[step]} />

      {step === 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {typeOptions.map((opt) => {
            const Icon = opt.icon;
            return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, type: opt.value }))}
              className={`rounded-2xl border-2 p-6 text-center transition-all ${
                form.type === opt.value
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                <Icon className="h-6 w-6 text-primary" />
              </div>
              <p className="font-semibold">{opt.label}</p>
            </button>
            );
          })}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Nome do pet <span className="text-destructive">*</span></Label>
            <Input id="name" value={form.pet.name} onChange={(e) => updatePet("name", e.target.value)} className="mt-1 rounded-xl" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="type">Espécie <span className="text-destructive">*</span></Label>
              <Input id="type" value={form.pet.type} onChange={(e) => updatePet("type", e.target.value)} className="mt-1 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="breed">Raça <span className="text-destructive">*</span></Label>
              <Input id="breed" value={form.pet.breed} onChange={(e) => updatePet("breed", e.target.value)} className="mt-1 rounded-xl" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="age">Idade <span className="text-destructive">*</span></Label>
              <Input id="age" value={form.pet.age} onChange={(e) => updatePet("age", e.target.value)} className="mt-1 rounded-xl" placeholder="Ex: 2 anos" />
            </div>
            <div>
              <Label htmlFor="gender">Sexo</Label>
              <select
                id="gender"
                value={form.pet.gender}
                onChange={(e) => updatePet("gender", e.target.value as PetGender)}
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="MALE">Macho</option>
                <option value="FEMALE">Fêmea</option>
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="size">Porte</Label>
            <select
              id="size"
              value={form.pet.size}
              onChange={(e) => updatePet("size", e.target.value as PetSize)}
              className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="SMALL">Pequeno</option>
              <option value="MEDIUM">Médio</option>
              <option value="LARGE">Grande</option>
            </select>
          </div>
          <div>
            <Label htmlFor="description">Descrição <span className="text-destructive">*</span></Label>
            <Textarea
              id="description"
              value={form.pet.description}
              onChange={(e) => updatePet("description", e.target.value)}
              className="mt-1 rounded-xl min-h-24"
              placeholder="Descreva o pet, características marcantes..."
            />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.pet.vaccinated} onChange={(e) => updatePet("vaccinated", e.target.checked)} />
              Vacinado
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.pet.castrated} onChange={(e) => updatePet("castrated", e.target.checked)} />
              Castrado
            </label>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="text-center">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (uploading) return;
              const file = e.dataTransfer.files?.[0];
              if (!file) return;
              if (!ALLOWED_DROP_MIMES.has(file.type)) {
                toast.error("Envie uma imagem JPG, PNG, WebP ou GIF.");
                return;
              }
              void processImageFile(file);
            }}
            className={`mx-auto flex h-48 w-full max-w-sm items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted transition-colors ${
              dragging ? "border-primary bg-primary/5" : "border-border"
            }`}
          >
            {imagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element -- preview local (blob/data URL), next/image não otimiza
              <img src={imagePreview} alt="Prévia" className="h-full w-full object-cover" />
            ) : (
              <p className="px-4 text-sm text-muted-foreground">
                Arraste uma foto aqui ou clique abaixo para selecionar
              </p>
            )}
          </div>
          <Label htmlFor="photo" className="mt-4 inline-block cursor-pointer">
            <span className="rounded-xl bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">
              {uploading ? "Enviando foto..." : "Selecionar foto"}
            </span>
            <input
              id="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploading}
              className="hidden"
              onChange={handleImageUpload}
            />
          </Label>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="location">Localização / Bairro <span className="text-destructive">*</span></Label>
            <Input
              id="location"
              value={form.pet.location}
              onChange={(e) => updatePet("location", e.target.value)}
              className="mt-1 rounded-xl"
              placeholder="Ex: Savassi, Belo Horizonte"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Clique no mapa ou use sua localização para marcar o ponto exato e avisar vizinhos próximos.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              disabled={locating}
              onClick={handleUseMyLocation}
            >
              <LocateFixed className="mr-1.5 h-4 w-4" />
              {locating ? "Localizando..." : "Usar minha localização"}
            </Button>
          </div>
          <LocationPickerMap
            latitude={form.pet.latitude}
            longitude={form.pet.longitude}
            postType={form.type}
            onChange={(lat, lng) => {
              setLatInput(String(lat));
              setLngInput(String(lng));
              setForm((prev) => ({
                ...prev,
                pet: { ...prev.pet, latitude: lat, longitude: lng },
              }));
            }}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="lat">Latitude (opcional)</Label>
              <Input
                id="lat"
                type="number"
                step="any"
                min={-90}
                max={90}
                value={latInput}
                onChange={(e) => {
                  setLatInput(e.target.value);
                  updatePet("latitude", parseCoord(e.target.value, -90, 90));
                }}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="lng">Longitude (opcional)</Label>
              <Input
                id="lng"
                type="number"
                step="any"
                min={-180}
                max={180}
                value={lngInput}
                onChange={(e) => {
                  setLngInput(e.target.value);
                  updatePet("longitude", parseCoord(e.target.value, -180, 180));
                }}
                className="mt-1 rounded-xl"
              />
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="whatsapp">WhatsApp</Label>
            <Input
              id="whatsapp"
              value={form.whatsapp ?? ""}
              disabled={form.sharePhonePublicly === false}
              onChange={(e) => setForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
              className="mt-1 rounded-xl"
              placeholder="+55 31 99999-9999"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.sharePhonePublicly ?? true}
              onChange={(e) => setForm((prev) => ({ ...prev, sharePhonePublicly: e.target.checked }))}
            />
            Compartilhar meu telefone publicamente
          </label>
          <div>
            <Label htmlFor="instagram">Instagram (opcional)</Label>
            <Input
              id="instagram"
              value={form.instagram ?? ""}
              onChange={(e) => setForm((prev) => ({ ...prev, instagram: e.target.value }))}
              className="mt-1 rounded-xl"
              placeholder="@seuusuario"
            />
          </div>
        </div>
      )}

      <div className="mt-8 flex justify-between">
        <Button
          variant="outline"
          className="rounded-xl"
          disabled={step === 0 || loading}
          onClick={() => setStep((s) => s - 1)}
        >
          Voltar
        </Button>
        {step < STEPS.length - 1 ? (
          <Button className="rounded-xl" onClick={goToNextStep} disabled={uploading}>
            Próximo passo
          </Button>
        ) : (
          <Button className="rounded-xl" onClick={handleSubmit} disabled={loading || uploading}>
            {loading ? "Publicando..." : "Publicar anúncio"}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function PostPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-8 h-96 animate-pulse bg-muted rounded-2xl" />}>
      <PostWizardContent />
    </Suspense>
  );
}
