import henriqueImg from "@/assets/persons/Henrique.jpeg";
import isabellaImg from "@/assets/persons/Isabella.jpeg";
import issagaImg from "@/assets/persons/Issaga.jpeg";
import leandroImg from "@/assets/persons/Leandro.jpeg";
import leonardoImg from "@/assets/persons/Leonardo.jpeg";
import leticiaImg from "@/assets/persons/Leticia.jpeg";
import lucianoImg from "@/assets/persons/Luciano.jpeg";
import marceloImg from "@/assets/persons/Marcelo.jpeg";
import mariaEduardaImg from "@/assets/persons/Maria_Eduarda.jpeg";
import rithielyImg from "@/assets/persons/Rithiely.jpeg";
import carlosAugustoBohnImg from "@/assets/persons/Carlos_Augusto_Bohn.png";
import rodrigoDelduqueImg from "@/assets/persons/Rodrigo_Delduque.png";

export interface Person {
  id: string;
  name: string;
  imageSrc: string;
  registeredAt: string;
  additionalPhotos?: string[];
}

export function getPersonPhotoSources(person: Person): string[] {
  if (person.additionalPhotos && person.additionalPhotos.length > 0) {
    return [person.imageSrc, ...person.additionalPhotos];
  }
  return [person.imageSrc];
}

export const initialPersons: Person[] = [
  { id: "1", name: "Henrique", imageSrc: henriqueImg, registeredAt: "2025-01-15" },
  { id: "2", name: "Isabella", imageSrc: isabellaImg, registeredAt: "2025-01-15" },
  { id: "3", name: "Issaga", imageSrc: issagaImg, registeredAt: "2025-01-15" },
  { id: "4", name: "Leandro", imageSrc: leandroImg, registeredAt: "2025-01-15" },
  { id: "5", name: "Leonardo", imageSrc: leonardoImg, registeredAt: "2025-01-15" },
  { id: "6", name: "Letícia", imageSrc: leticiaImg, registeredAt: "2025-01-15" },
  { id: "7", name: "Luciano", imageSrc: lucianoImg, registeredAt: "2025-01-15" },
  { id: "8", name: "Marcelo", imageSrc: marceloImg, registeredAt: "2025-01-15" },
  { id: "9", name: "Maria Eduarda", imageSrc: mariaEduardaImg, registeredAt: "2025-01-15" },
  { id: "10", name: "Rithiély", imageSrc: rithielyImg, registeredAt: "2025-01-15" },
  { id: "11", name: "Carlos Augusto Bohn", imageSrc: carlosAugustoBohnImg, registeredAt: "2026-04-13" },
  { id: "12", name: "Rodrigo Delduque", imageSrc: rodrigoDelduqueImg, registeredAt: "2026-04-13" },
];

const STORAGE_KEY = "fmp_face_recognition_persons";

export function loadStoredPersons(): Person[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      console.error("Falha ao carregar cadastros locais.");
    }
  }
  return initialPersons;
}

export function saveStoredPersons(persons: Person[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persons));
}
