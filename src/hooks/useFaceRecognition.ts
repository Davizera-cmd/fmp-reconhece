import { useState, useRef, useCallback, useEffect } from "react";
import * as faceapi from "face-api.js";
import { Person, loadStoredPersons, saveStoredPersons, getPersonPhotoSources } from "@/data/persons";
import {
  FACE_MATCH_DISTANCE_THRESHOLD,
  distanceToSimilarityPercent,
  logFaceMatchDebug,
} from "@/lib/faceDescriptorSimilarity";

interface LabeledPerson {
  person: Person;
  descriptor: Float32Array;
}

const REMOTE_MODEL_BASE =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";

const DESCRIPTOR_CACHE_PREFIX = "fmp_face_desc_cache_";

function getCachedDescriptor(key: string): Float32Array | null {
  try {
    const raw = localStorage.getItem(DESCRIPTOR_CACHE_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return new Float32Array(parsed);
      }
    }
  } catch {
    // Se falhar o parse, recalcula sem mascarar fluxo crítico
  }
  return null;
}

function setCachedDescriptor(key: string, descriptor: Float32Array): void {
  try {
    localStorage.setItem(DESCRIPTOR_CACHE_PREFIX + key, JSON.stringify(Array.from(descriptor)));
  } catch {
    // LocalStorage cheio ou indisponível
  }
}

async function descriptorFromImage(imageSrc: string, cacheKey?: string): Promise<Float32Array | null> {
  if (cacheKey) {
    const cached = getCachedDescriptor(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const img = await faceapi.fetchImage(imageSrc);
  const detection = await faceapi
    .detectSingleFace(img)
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (detection) {
    if (cacheKey) {
      setCachedDescriptor(cacheKey, detection.descriptor);
    }
    return detection.descriptor;
  }
  return null;
}

async function loadFaceModels(modelBaseUri: string): Promise<void> {
  await Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri(modelBaseUri),
    faceapi.nets.faceLandmark68Net.loadFromUri(modelBaseUri),
    faceapi.nets.faceRecognitionNet.loadFromUri(modelBaseUri),
  ]);
}

export function useFaceRecognition() {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [persons, setPersons] = useState<Person[]>(() => loadStoredPersons());
  const labeledRef = useRef<LabeledPerson[]>([]);
  const [dbReady, setDbReady] = useState(false);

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
    };

    load().catch((e) => {
      const msg = e instanceof Error ? e.message : String(e);
      setLoadError(msg);
      setLoading(false);
    });
  }, []);

  const buildDatabase = useCallback(async () => {
    if (modelsLoaded) {
      setLoading(true);
      const labeled: LabeledPerson[] = [];

      try {
        // Processa as pessoas em paralelo com concorrência otimizada
        const tasks = persons.flatMap((person) => {
          const photoSources = getPersonPhotoSources(person);
          return photoSources.map(async (photoSrc, photoIndex) => {
            const cacheKey = `${person.id}_${photoIndex}`;
            try {
              const descriptor = await descriptorFromImage(photoSrc, cacheKey);
              if (descriptor) {
                return { person, descriptor };
              }
            } catch (err) {
              console.warn(`Erro ao extrair descritor de ${person.name}:`, err);
            }
            return null;
          });
        });

        const results = await Promise.all(tasks);
        results.forEach((item) => {
          if (item) {
            labeled.push(item);
          }
        });

        labeledRef.current = labeled;
      } finally {
        setDbReady(true);
        setLoading(false);
      }
    }
  }, [modelsLoaded, persons]);

  useEffect(() => {
    if (modelsLoaded) {
      buildDatabase();
    }
  }, [modelsLoaded, buildDatabase]);

  const matchFace = useCallback(
    async (
      imageElement: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
    ): Promise<{ person: Person; distance: number } | null> => {
      if (dbReady && labeledRef.current.length > 0) {
        const detection = await faceapi
          .detectSingleFace(imageElement)
          .withFaceLandmarks()
          .withFaceDescriptor();

        if (detection) {
          let bestMatch: { person: Person; distance: number } | null = null;
          for (const entry of labeledRef.current) {
            const distance = faceapi.euclideanDistance(detection.descriptor, entry.descriptor);
            if (!bestMatch || distance < bestMatch.distance) {
              bestMatch = { person: entry.person, distance };
            }
          }

          if (bestMatch && bestMatch.distance < FACE_MATCH_DISTANCE_THRESHOLD) {
            logFaceMatchDebug("matchFace", bestMatch.distance, distanceToSimilarityPercent(bestMatch.distance));
            return bestMatch;
          }
        }
      }
      return null;
    },
    [dbReady]
  );

  const matchAllFaces = useCallback(
    async (
      imageElement: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
    ): Promise<
      Array<{
        person: Person | null;
        distance: number | null;
        box: { x: number; y: number; width: number; height: number };
      }>
    > => {
      if (dbReady) {
        const detections = await faceapi
          .detectAllFaces(imageElement)
          .withFaceLandmarks()
          .withFaceDescriptors();

        if (detections && detections.length > 0) {
          return detections.map((det, index) => {
            const { x, y, width, height } = det.detection.box;
            let bestMatch: { person: Person; distance: number } | null = null;
            for (const entry of labeledRef.current) {
              const distance = faceapi.euclideanDistance(det.descriptor, entry.descriptor);
              if (!bestMatch || distance < bestMatch.distance) {
                bestMatch = { person: entry.person, distance };
              }
            }
            if (bestMatch && bestMatch.distance < FACE_MATCH_DISTANCE_THRESHOLD) {
              const sim = distanceToSimilarityPercent(bestMatch.distance);
              logFaceMatchDebug(`matchAllFaces#${index} -> ${bestMatch.person.name}`, bestMatch.distance, sim);
              return { person: bestMatch.person, distance: bestMatch.distance, box: { x, y, width, height } };
            }
            return { person: null, distance: null, box: { x, y, width, height } };
          });
        }
      }
      return [];
    },
    [dbReady]
  );

  const addPerson = useCallback(
    async (name: string, imageSrc: string, additionalPhotos: string[] = []): Promise<Person> => {
      const newPerson: Person = {
        id: crypto.randomUUID(),
        name: name.trim(),
        imageSrc,
        additionalPhotos,
        registeredAt: new Date().toISOString().split("T")[0],
      };

      setPersons((prev) => {
        const updated = [...prev, newPerson];
        saveStoredPersons(updated);
        return updated;
      });

      // Extrai e armazena os descritores do novo registro
      const photoSources = getPersonPhotoSources(newPerson);
      for (let i = 0; i < photoSources.length; i++) {
        const photoSrc = photoSources[i];
        const cacheKey = `${newPerson.id}_${i}`;
        const desc = await descriptorFromImage(photoSrc, cacheKey);
        if (desc) {
          labeledRef.current.push({ person: newPerson, descriptor: desc });
        }
      }

      return newPerson;
    },
    []
  );

  const removePerson = useCallback((id: string) => {
    setPersons((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveStoredPersons(updated);
      return updated;
    });

    labeledRef.current = labeledRef.current.filter((item) => item.person.id !== id);
  }, []);

  return {
    modelsLoaded,
    loading,
    loadError,
    dbReady,
    persons,
    matchFace,
    matchAllFaces,
    addPerson,
    removePerson,
  };
}
