import { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Avatar,
  IconButton,
  Stack,
  Alert,
  Checkbox,
  FormControlLabel,
  Tooltip,
} from "@mui/material";
import {
  PersonAdd,
  Close,
  PhotoCamera,
  AddPhotoAlternate,
} from "@mui/icons-material";
import { compressImageToDataUrl } from "@/lib/imageCompression";

export interface RegisterPayload {
  name: string;
  additionalPhotos: string[];
  lgpdAccepted: boolean;
}

interface QuickRegisterProps {
  open: boolean;
  capturedImage: string;
  onRegister: (payload: RegisterPayload) => Promise<void> | void;
  onCancel: () => void;
}

export default function QuickRegister({
  open,
  capturedImage,
  onRegister,
  onCancel,
}: QuickRegisterProps) {
  const [name, setName] = useState("");
  const [additionalPhotos, setAdditionalPhotos] = useState<string[]>([]);
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setAdditionalPhotos([]);
      setLgpdAccepted(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && lgpdAccepted && !submitting) {
      setSubmitting(true);
      try {
        await onRegister({
          name: name.trim(),
          additionalPhotos,
          lgpdAccepted,
        });
      } finally {
        setSubmitting(false);
      }
    }
  };

  const startCamera = async () => {
    setCameraModalOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraModalOpen(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraModalOpen(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0);
    const rawData = canvas.toDataURL("image/jpeg", 0.9);
    const compressed = await compressImageToDataUrl(rawData);
    setAdditionalPhotos((prev) => [...prev, compressed]);
    stopCamera();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result === "string") {
            const comp = await compressImageToDataUrl(reader.result);
            setAdditionalPhotos((prev) => [...prev, comp]);
          }
        };
        reader.readAsDataURL(files[i]);
      }
    }
  };

  const removePhoto = (index: number) => {
    setAdditionalPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onCancel}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          elevation: 0,
          sx: {
            borderRadius: 3.5,
            p: 1.5,
            boxShadow: "0 10px 40px rgba(0, 0, 0, 0.12)",
          },
        }}
      >
        <form onSubmit={handleSubmit}>
          <DialogTitle
            sx={{
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 2,
              pt: 1,
              pb: 1,
              color: "primary.main",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <PersonAdd color="primary" />
              <Typography variant="h6" fontWeight={800} color="primary.main">
                Solicitar Cadastro
              </Typography>
            </Stack>
            <IconButton size="small" onClick={onCancel} sx={{ color: "text.secondary" }}>
              <Close fontSize="small" />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={{ px: 2, pt: 1, pb: 2 }}>
            <Stack spacing={2.5} alignItems="center">
              <Avatar
                src={capturedImage}
                alt="Foto capturada"
                sx={{
                  width: 88,
                  height: 88,
                  border: 2,
                  borderColor: "primary.main",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
                }}
              />

              <TextField
                label="Nome Completo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Maria da Silva"
                fullWidth
                size="small"
                required
                autoFocus
              />

              <Box sx={{ width: "100%" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    FOTOS COMPLEMENTARES ({additionalPhotos.length})
                  </Typography>
                  <Stack direction="row" spacing={0.5}>
                    <Tooltip title="Tirar foto complementar pela webcam">
                      <IconButton size="small" onClick={startCamera}>
                        <PhotoCamera fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Adicionar fotos do computador">
                      <IconButton size="small" onClick={() => fileInputRef.current?.click()}>
                        <AddPhotoAlternate fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    multiple
                    accept="image/*"
                    onChange={handleFileUpload}
                  />
                </Stack>

                {additionalPhotos.length > 0 && (
                  <Stack direction="row" spacing={1} sx={{ overflowX: "auto", py: 0.5 }}>
                    {additionalPhotos.map((photo, idx) => (
                      <Box key={idx} sx={{ position: "relative", flexShrink: 0 }}>
                        <Box
                          component="img"
                          src={photo}
                          alt={`Extra ${idx + 1}`}
                          sx={{ width: 50, height: 50, borderRadius: 1.5, objectFit: "cover" }}
                        />
                        <IconButton
                          size="small"
                          onClick={() => removePhoto(idx)}
                          sx={{
                            position: "absolute",
                            top: -6,
                            right: -6,
                            bgcolor: "error.main",
                            color: "white",
                            p: 0.2,
                            "&:hover": { bgcolor: "error.dark" },
                          }}
                        >
                          <Close sx={{ fontSize: 12 }} />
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
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.35 }}>
                    Autorizo o armazenamento da minha imagem e vetor facial para fins estritamente acadêmicos (LGPD).
                  </Typography>
                }
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 2, pb: 1.5, pt: 0, justifyContent: "flex-end" }}>
            <Button
              onClick={onCancel}
              disabled={submitting}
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
              disabled={!name.trim() || !lgpdAccepted || submitting}
              disableElevation
              sx={{
                borderRadius: 2,
                px: 3,
                fontWeight: 600,
                textTransform: "none",
              }}
            >
              {submitting ? "Enviando..." : "Enviar Solicitação"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={cameraModalOpen} onClose={stopCamera} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Capturar Foto Adicional</DialogTitle>
        <DialogContent sx={{ textAlign: "center", p: 2 }}>
          <Box
            component="video"
            ref={videoRef}
            autoPlay
            playsInline
            muted
            sx={{ width: "100%", height: 260, objectFit: "cover", borderRadius: 2, bgcolor: "black" }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={stopCamera} sx={{ borderRadius: 2, textTransform: "none" }}>
            Cancelar
          </Button>
          <Button onClick={capturePhoto} variant="contained" sx={{ borderRadius: 2, textTransform: "none" }}>
            Capturar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
