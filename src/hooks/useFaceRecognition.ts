import { useState, useCallback, useEffect } from "react";
import * as faceapi from "modern-face-api";
import { Person } from "@/data/persons";

const REMOTE_MODEL_BASE =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";

async function descriptorFromImage(imageSrc: string): Promise<Float32Array | null> {
  const img = await faceapi.fetchImage(imageSrc);
  const detection = await faceapi
    .detectSingleFace(img)
    .withFaceLandmarks()
    .withFaceDescriptor();

  return detection ? detection.descriptor : null;
}

async function loadFaceModels(modelBaseUri: string): Promise<void> {
  await Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri(modelBaseUri),
    faceapi.nets.tinyFaceDetector.loadFromUri(modelBaseUri),
    faceapi.nets.faceLandmark68Net.loadFromUri(modelBaseUri),
    faceapi.nets.faceRecognitionNet.loadFromUri(modelBaseUri),
  ]);
}

export function useFaceRecognition() {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const base = import.meta.env.BASE_URL.endsWith("/")
        ? import.meta.env.BASE_URL
        : `${import.meta.env.BASE_URL}/`;
      const localModels = `${base}models`;
      try {
        await loadFaceModels(localModels);
      } catch (e) {
        console.warn("Modelos locais indisponíveis, utilizando CDN remota:", e);
        await loadFaceModels(REMOTE_MODEL_BASE);
      }
      setModelsLoaded(true);
      setLoading(false);
    };

    load().catch((e) => {
      const msg = e instanceof Error ? e.message : String(e);
      setLoadError(msg);
      setLoading(false);
    });
  }, []);

  const matchAllFacesRemote = useCallback(
    async (
      imageElement: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
    ): Promise<
      Array<{
        person: Person | null;
        distance: number | null;
        box: { x: number; y: number; width: number; height: number };
      }>
    > => {
      if (!modelsLoaded) return [];

      const detections = await faceapi
        .detectAllFaces(imageElement)
        .withFaceLandmarks()
        .withFaceDescriptors();

      if (!detections || detections.length === 0) return [];

      return Promise.all(
        detections.map(async (det) => {
          const { x, y, width, height } = det.detection.box;
          const response = await fetch("/api/reconhecer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ descriptor: Array.from(det.descriptor) }),
          });

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `Falha no serviço de reconhecimento (${response.status}).`);
          }

          const data = await response.json();
          if (data.matched && data.name) {
            return {
              person: {
                id: "remote",
                name: data.name,
                imageSrc: typeof data.photoDataUrl === "string" ? data.photoDataUrl : "",
                registeredAt: new Date().toISOString(),
              },
              distance: typeof data.distance === "number" ? data.distance : null,
              box: { x, y, width, height },
            };
          }

          return { person: null, distance: null, box: { x, y, width, height } };
        })
      );
    },
    [modelsLoaded]
  );

  const extractSingleDescriptor = useCallback(
    async (imageSrc: string): Promise<number[] | null> => {
      if (!modelsLoaded) return null;
      const descriptor = await descriptorFromImage(imageSrc);
      return descriptor ? Array.from(descriptor) : null;
    },
    [modelsLoaded]
  );

  const detectLiveFace = useCallback(
    async (input: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement) => {
      if (!modelsLoaded) return null;
      try {
        const detection = await faceapi.detectSingleFace(
          input,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.35 })
        );
        return detection ? detection.box : null;
      } catch (e) {
        console.warn("Erro no detectLiveFace:", e);
        return null;
      }
    },
    [modelsLoaded]
  );

  return {
    modelsLoaded,
    loading,
    loadError,
    matchAllFacesRemote,
    extractSingleDescriptor,
    detectLiveFace,
  };
}
