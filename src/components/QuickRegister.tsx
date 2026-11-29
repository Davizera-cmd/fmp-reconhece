import { useState, useRef, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardContent,
  CardActions,
  TextField,
  Button,
  Box,
  Typography,
  Avatar,
  IconButton,
  Stack,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import {
  PersonAdd,
  UploadFile,
  Close,
  PhotoCamera,
  Refresh,
} from "@mui/icons-material";

export interface RegisterPayload {
  name: string;
  additionalPhotos: string[];
  lgpdAccepted: boolean;
}

interface QuickRegisterProps {
  capturedImage: string;
  onRegister: (payload: RegisterPayload) => void;
  onCancel: () => void;
}

const ACCEPTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function isAllowedImageFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  if (mime && ACCEPTED_MIME_TYPES.has(mime)) return true;
  const name = file.name.toLowerCase();
  return /\.(jpe?g|png|webp)$/.test(name);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Formato inválido de arquivo"));
    };
    reader.onerror = () => reject(reader.error || new Error("Erro na leitura"));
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
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (cameraModalOpen) {
      navigator.mediaDevices
        ?.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } })
        .then((stream) => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(() => {
          setUploadError("Não foi possível acessar a câmera para fotos adicionais.");
          setCameraModalOpen(false);
        });
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraModalOpen]);

  const captureFromModal = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        setAdditionalPhotos((prev) => [...prev, dataUrl]);
        setCameraModalOpen(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && lgpdAccepted) {
      onRegister({
        name: name.trim(),
        additionalPhotos,
        lgpdAccepted,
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
              Tire fotos pela câmera ou envie arquivos de outros ângulos para calibrar o reconhecimento.
            </Typography>

            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                color="primary"
                startIcon={<PhotoCamera />}
                onClick={() => setCameraModalOpen(true)}
                fullWidth
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
              >
                Tirar Foto
              </Button>

              <Button
                variant="outlined"
                color="primary"
                startIcon={<UploadFile />}
                onClick={() => fileInputRef.current?.click()}
                fullWidth
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
              >
                Enviar Fotos
              </Button>
            </Stack>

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
                        borderRadius: 1.5,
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

          <FormControlLabel
            control={
              <Checkbox
                checked={lgpdAccepted}
                onChange={(e) => setLgpdAccepted(e.target.checked)}
                color="primary"
              />
            }
            label={
              <Typography variant="caption" color="text.secondary">
                Autorizo o armazenamento da minha imagem e vetor facial para fins de demonstração acadêmica (LGPD).
              </Typography>
            }
          />

          <CardActions sx={{ p: 0, justifyContent: "flex-end", gap: 1 }}>
            <Button
              onClick={onCancel}
              sx={{
                bgcolor: "action.hover",
                color: "text.primary",
                borderRadius: 2,
                px: 2.5,
                fontWeight: 600,
                textTransform: "none",
                "&:hover": { bgcolor: "action.selected" },
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={!name.trim() || !lgpdAccepted}
              disableElevation
              sx={{
                borderRadius: 2,
                px: 3,
                fontWeight: 600,
                textTransform: "none",
              }}
            >
              Concluir Cadastro
            </Button>
          </CardActions>
        </Box>
      </CardContent>

      <Dialog open={cameraModalOpen} onClose={() => setCameraModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: "bold", pb: 1 }}>
          Capturar Foto Complementar
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", alignItems: "center", pt: 1 }}>
          <Box
            sx={{
              position: "relative",
              width: "100%",
              aspectRatio: "4/3",
              borderRadius: 2,
              overflow: "hidden",
              bgcolor: "black",
              mb: 2,
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: "scaleX(-1)",
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, justifyContent: "space-between" }}>
          <Button
            onClick={() => setCameraModalOpen(false)}
            sx={{
              bgcolor: "action.hover",
              color: "text.primary",
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<PhotoCamera />}
            disableElevation
            onClick={captureFromModal}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
          >
            Capturar Foto
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
