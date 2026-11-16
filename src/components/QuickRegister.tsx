import { useState, useRef } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  TextField,
  Typography,
  IconButton,
  Alert,
  Stack,
  Avatar,
} from "@mui/material";
import {
  PersonAdd,
  ArrowBack,
  UploadFile,
  Close,
} from "@mui/icons-material";

export interface RegisterPayload {
  name: string;
  additionalPhotos: string[];
}

interface QuickRegisterProps {
  capturedImage: string;
  onRegister: (payload: RegisterPayload) => void;
  onCancel: () => void;
}

const ACCEPTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function isAllowedImageFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  if (mime && ACCEPTED_MIME_TYPES.has(mime)) {
    return true;
  }
  const name = file.name.toLowerCase();
  return /\.(jpe?g|png|webp)$/.test(name);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Formato de leitura inválido"));
      }
    };
    reader.onerror = () => reject(new Error("Falha ao ler o arquivo selecionado"));
    reader.readAsDataURL(file);
  });
}

export default function QuickRegister({
  capturedImage,
  onRegister,
  onCancel,
}: QuickRegisterProps) {
  const [name, setName] = useState("");
  const [additionalPhotos, setAdditionalPhotos] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onRegister({
        name: name.trim(),
        additionalPhotos,
      });
    }
  };

  const handleAdditionalPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    e.target.value = "";
    setUploadError("");

    if (files && files.length > 0) {
      const validFiles = Array.from(files).filter(isAllowedImageFile);
      if (validFiles.length !== files.length) {
        setUploadError("Alguns arquivos foram ignorados. Use apenas JPG, PNG ou WEBP.");
      }

      try {
        const dataUrls = await Promise.all(validFiles.map(readFileAsDataUrl));
        setAdditionalPhotos((prev) => [...prev, ...dataUrls]);
      } catch {
        setUploadError("Ocorreu um erro ao carregar uma ou mais imagens.");
      }
    }
  };

  const removePhoto = (index: number) => {
    setAdditionalPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <Card elevation={0} sx={{ maxWidth: 480, mx: "auto", borderRadius: 3, border: 1, borderColor: "divider" }}>
      <CardHeader
        avatar={
          <Avatar sx={{ bgcolor: "primary.main" }}>
            <PersonAdd />
          </Avatar>
        }
        title={<Typography variant="h6">Novo Cadastro Facial</Typography>}
        subheader="Conforme as diretrizes, informe apenas o nome da pessoa"
      />

      <CardContent>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 3 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1, fontWeight: "bold" }}>
            FOTO PRINCIPAL
          </Typography>
          <Box
            component="img"
            src={capturedImage}
            alt="Captura principal"
            sx={{
              width: 120,
              height: 120,
              borderRadius: 2,
              objectFit: "cover",
              border: 2,
              borderColor: "primary.main",
            }}
          />
        </Box>

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            required
            label="Nome Completo"
            variant="outlined"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Digite o nome..."
            autoFocus
            sx={{ mb: 2 }}
          />

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: "bold" }}>
              Fotos Complementares (Opcional)
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
              Envie fotos de outros ângulos para maior precisão do reconhecimento.
            </Typography>

            <Button
              variant="outlined"
              color="primary"
              startIcon={<UploadFile />}
              onClick={() => fileInputRef.current?.click()}
              fullWidth
            >
              Adicionar Fotos
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              multiple
              onChange={(e) => void handleAdditionalPhotos(e)}
            />

            {uploadError && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                {uploadError}
              </Alert>
            )}

            {additionalPhotos.length > 0 && (
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
                {additionalPhotos.map((photo, index) => (
                  <Box key={index} sx={{ position: "relative" }}>
                    <Box
                      component="img"
                      src={photo}
                      alt={`Foto extra ${index + 1}`}
                      sx={{
                        width: 56,
                        height: 56,
                        borderRadius: 1,
                        objectFit: "cover",
                        border: 1,
                        borderColor: "divider",
                      }}
                    />
                    <IconButton
                      size="small"
                      onClick={() => removePhoto(index)}
                      sx={{
                        position: "absolute",
                        top: -8,
                        right: -8,
                        bgcolor: "error.main",
                        color: "white",
                        p: 0.3,
                        "&:hover": { bgcolor: "error.dark" },
                      }}
                    >
                      <Close sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Box>
                ))}
              </Stack>
            )}
          </Box>

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button variant="text" color="inherit" startIcon={<ArrowBack />} onClick={onCancel}>
              Voltar
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disableElevation
              disabled={!name.trim()}
              startIcon={<PersonAdd />}
              sx={{ borderRadius: 2 }}
            >
              Salvar Cadastro
            </Button>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}
