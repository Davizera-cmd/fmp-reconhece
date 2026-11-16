import { useRef, useState, useCallback, useEffect } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  Typography,
  Alert,
  Stack,
  IconButton,
  Paper,
  Tooltip,
} from "@mui/material";
import {
  PhotoCamera,
  Refresh,
  UploadFile,
} from "@mui/icons-material";
import { Person } from "@/data/persons";
import { distanceToSimilarityPercent } from "@/lib/faceDescriptorSimilarity";

export interface FaceResult {
  person: Person | null;
  distance: number | null;
  box: { x: number; y: number; width: number; height: number };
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

interface CameraCaptureProps {
  onCapture: (imageDataUrl: string) => void;
  onMultiCapture?: (imageDataUrl: string) => void;
  scanning?: boolean;
  faceResults?: FaceResult[];
}

export default function CameraCapture({
  onCapture,
  onMultiCapture,
  scanning,
  faceResults = [],
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewImgRef = useRef<HTMLImageElement>(null);

  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState("");
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [previewNonce, setPreviewNonce] = useState(0);

  const isMirrored = facingMode === "user" && !uploadPreviewUrl;

  const stopTracks = useCallback(() => {
    const video = videoRef.current;
    if (video?.srcObject) {
      (video.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
    setStreaming(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopTracks();
    setStreamError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreaming(true);
      }
    } catch {
      if (facingMode === "environment") {
        setFacingMode("user");
        setCameraNotice("Não foi possível acessar a câmera traseira.");
      } else {
        setStreamError("Acesso à câmera bloqueado. Por favor, verifique as permissões.");
      }
    }
  }, [facingMode, stopTracks]);

  useEffect(() => {
    void startCamera();
    return () => {
      stopTracks();
    };
  }, [startCamera, stopTracks]);

  useEffect(() => {
    setUploadPreviewUrl(null);
  }, [facingMode]);

  useEffect(() => {
    if (faceResults.length === 0 && !scanning && uploadPreviewUrl) {
      setUploadPreviewUrl(null);
    }
  }, [faceResults, scanning, uploadPreviewUrl]);

  useEffect(() => {
    if (overlayRef.current) {
      const overlay = overlayRef.current;
      const ctx = overlay.getContext("2d");
      if (ctx) {
        const imgEl = previewImgRef.current;
        const useStatic = uploadPreviewUrl && imgEl?.complete && imgEl.naturalWidth > 0;

        let vw = 640;
        let vh = 480;
        if (useStatic && imgEl) {
          vw = imgEl.naturalWidth;
          vh = imgEl.naturalHeight;
        } else if (videoRef.current) {
          vw = videoRef.current.videoWidth || 640;
          vh = videoRef.current.videoHeight || 480;
        }

        overlay.width = vw;
        overlay.height = vh;
        ctx.clearRect(0, 0, vw, vh);

        if (faceResults && faceResults.length > 0) {
          faceResults.forEach((result) => {
            const { x, y, width, height } = result.box;
            const isMatch = result.person !== null;

            ctx.strokeStyle = isMatch ? "#3FAB37" : "#E40F18";
            ctx.lineWidth = 3;
            ctx.strokeRect(x, y, width, height);

            const label = isMatch
              ? `${result.person!.name} (${distanceToSimilarityPercent(result.distance)}%)`
              : "Não Identificado";

            ctx.font = "bold 15px Arial";
            const textWidth = ctx.measureText(label).width;
            const labelHeight = 24;

            ctx.fillStyle = isMatch ? "rgba(63, 171, 55, 0.9)" : "rgba(228, 15, 24, 0.9)";
            ctx.fillRect(x, y - labelHeight - 2, textWidth + 12, labelHeight);

            ctx.fillStyle = "#ffffff";
            ctx.fillText(label, x + 6, y - 7);
          });
        }
      }
    }
  }, [faceResults, uploadPreviewUrl, previewNonce]);

  const dispatchImage = (dataUrl: string) => {
    if (onMultiCapture) {
      onMultiCapture(dataUrl);
    } else {
      onCapture(dataUrl);
    }
  };

  const capture = () => {
    setUploadPreviewUrl(null);
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        if (isMirrored) {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        dispatchImage(dataUrl);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setUploadError("");

    if (file) {
      if (isAllowedImageFile(file)) {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result;
          if (typeof dataUrl === "string") {
            setUploadPreviewUrl(dataUrl);
            dispatchImage(dataUrl);
          }
        };
        reader.onerror = () => {
          setUploadError("Falha ao ler o arquivo selecionado.");
        };
        reader.readAsDataURL(file);
      } else {
        setUploadError("Formato de imagem não suportado. Utilize JPG, PNG ou WEBP.");
      }
    }
  };

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      {/* Controles superiores sobrepostos ou junto da seleção da câmera */}
      <Box
        sx={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          px: 0.5,
        }}
      >
        <Box sx={{ display: "inline-flex" }}>
          <Button
            variant={facingMode === "user" ? "contained" : "text"}
            onClick={() => setFacingMode("user")}
            disabled={scanning}
            disableElevation
            sx={{
              bgcolor: facingMode === "user" ? "primary.main" : "action.hover",
              color: facingMode === "user" ? "#ffffff" : "text.primary",
              borderRadius: "999px 0 0 999px",
              px: 2.5,
              py: 0.8,
              fontWeight: 600,
              fontSize: "0.85rem",
              "&:hover": {
                bgcolor: facingMode === "user" ? "primary.dark" : "action.selected",
              },
            }}
          >
            Frontal
          </Button>
          <Button
            variant={facingMode === "environment" ? "contained" : "text"}
            onClick={() => setFacingMode("environment")}
            disabled={scanning}
            disableElevation
            sx={{
              bgcolor: facingMode === "environment" ? "primary.main" : "action.hover",
              color: facingMode === "environment" ? "#ffffff" : "text.primary",
              borderRadius: "0 999px 999px 0",
              px: 2.5,
              py: 0.8,
              fontWeight: 600,
              fontSize: "0.85rem",
              "&:hover": {
                bgcolor: facingMode === "environment" ? "primary.dark" : "action.selected",
              },
            }}
          >
            Traseira
          </Button>
        </Box>

        <Tooltip title="Reiniciar Câmera">
          <IconButton
            size="small"
            onClick={() => void startCamera()}
            sx={{
              bgcolor: "action.hover",
              color: "text.secondary",
              borderRadius: "50%",
              p: 1.1,
              "&:hover": {
                color: "text.primary",
                bgcolor: "action.selected",
              },
            }}
          >
            <Refresh fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Paper
        elevation={0}
        sx={{
          position: "relative",
          width: "100%",
          aspectRatio: "4/3",
          overflow: "hidden",
          borderRadius: 3,
          bgcolor: "black",
          border: 0,
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: isMirrored ? "scaleX(-1)" : "none",
            display: uploadPreviewUrl ? "none" : "block",
          }}
        />

        {uploadPreviewUrl && (
          <Box
            component="img"
            ref={previewImgRef}
            src={uploadPreviewUrl}
            alt="Imagem analisada"
            onLoad={() => setPreviewNonce((n) => n + 1)}
            sx={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              bgcolor: "black",
            }}
          />
        )}

        <canvas
          ref={overlayRef}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {streamError && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              p: 2,
              bgcolor: "rgba(0,0,0,0.8)",
            }}
          >
            <Alert severity="error">{streamError}</Alert>
          </Box>
        )}
      </Paper>

      {cameraNotice && <Alert severity="info">{cameraNotice}</Alert>}
      {uploadError && <Alert severity="error">{uploadError}</Alert>}

      <Stack direction="row" spacing={2} justifyContent="center" sx={{ width: "100%", pt: 1 }}>
        <Button
          variant="contained"
          color="primary"
          size="large"
          disableElevation
          startIcon={<PhotoCamera />}
          onClick={capture}
          disabled={!streaming || scanning}
          sx={{
            flex: 1,
            maxWidth: 240,
            py: 1.3,
            fontWeight: "bold",
            borderRadius: 2.5,
          }}
        >
          {scanning ? "Analisando..." : "Identificar Rosto"}
        </Button>

        <Button
          variant="text"
          startIcon={<UploadFile />}
          onClick={() => fileInputRef.current?.click()}
          disabled={scanning}
          sx={{
            bgcolor: "action.hover",
            color: "text.primary",
            px: 2.5,
            py: 1.3,
            fontWeight: 600,
            borderRadius: 2.5,
            "&:hover": {
              bgcolor: "action.selected",
            },
          }}
        >
          Enviar Foto
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
        />
      </Stack>
    </Box>
  );
}
