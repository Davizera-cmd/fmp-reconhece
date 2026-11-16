import { useState, useCallback } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  Card,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Stack,
  Avatar,
  Paper,
  Chip,
} from "@mui/material";
import {
  Brightness4,
  Brightness7,
  Group,
  CheckCircle,
  WarningAmber,
  PersonAdd,
} from "@mui/icons-material";
import CameraCapture, { FaceResult } from "@/components/CameraCapture";
import QuickRegister, { RegisterPayload } from "@/components/QuickRegister";
import PersonDatabaseDrawer from "@/components/PersonDatabaseDrawer";
import { useFaceRecognition } from "@/hooks/useFaceRecognition";
import { useColorMode } from "@/theme/ThemeProvider";
import { distanceToSimilarityPercent } from "@/lib/faceDescriptorSimilarity";

import fmpLightLogo from "@/assets/logo/fmplight.jpeg";
import fmpDarkLogo from "@/assets/logo/fmpdark.jpeg";

type AppState = "camera" | "result" | "register";

export default function Index() {
  const { mode, toggleColorMode } = useColorMode();
  const {
    loading,
    loadError,
    modelsLoaded,
    dbReady,
    persons,
    matchAllFaces,
    addPerson,
    removePerson,
    importPersons,
  } = useFaceRecognition();

  const [state, setState] = useState<AppState>("camera");
  const [scanning, setScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [faceResults, setFaceResults] = useState<FaceResult[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleMultiCapture = useCallback(
    async (imageDataUrl: string) => {
      setCapturedImage(imageDataUrl);
      setScanning(true);

      const img = new Image();
      img.src = imageDataUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
      });

      const results = await matchAllFaces(img);
      setFaceResults(results);
      setScanning(false);

      if (results.length === 0) {
        setState("result");
      }
    },
    [matchAllFaces]
  );

  const handleRegister = useCallback(
    async (payload: RegisterPayload) => {
      if (capturedImage) {
        await addPerson(payload.name, capturedImage, payload.additionalPhotos);
        reset();
      }
    },
    [addPerson, capturedImage]
  );

  const reset = () => {
    setState("camera");
    setCapturedImage(null);
    setFaceResults([]);
  };

  if (loadError) {
    return (
      <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", p: 3 }}>
        <Card sx={{ maxWidth: 440, p: 3, textAlign: "center", border: 1, borderColor: "divider" }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            Não foi possível carregar os modelos de reconhecimento facial.
          </Alert>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {loadError}
          </Typography>
          <Button variant="contained" color="primary" onClick={() => window.location.reload()}>
            Tentar Novamente
          </Button>
        </Card>
      </Box>
    );
  }

  if (!modelsLoaded || !dbReady || loading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <CircularProgress size={46} color="primary" />
        <Typography variant="body2" color="text.secondary" fontWeight="bold">
          Carregando modelos e base de dados...
        </Typography>
      </Box>
    );
  }

  const unknownFaces = faceResults.filter((r) => r.person === null);
  const knownFaces = faceResults.filter((r) => r.person !== null);
  const currentLogo = mode === "dark" ? fmpDarkLogo : fmpLightLogo;

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header Moderno Clean */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: mode === "light" ? "#ffffff" : "#000000",
          color: mode === "light" ? "#1f2937" : "#ffffff",
          borderBottom: 1,
          borderColor: mode === "light" ? "divider" : "#1f1f1f",
          py: 0.5,
        }}
      >
        <Container maxWidth="md">
          <Toolbar disableGutters sx={{ justifyContent: "space-between", minHeight: 90 }}>
            <Stack direction="row" alignItems="center" spacing={2.5}>
              <Box
                component="img"
                src={currentLogo}
                alt="Faculdade Municipal de Palhoça"
                sx={{
                  height: { xs: 58, sm: 72 },
                  width: "auto",
                  objectFit: "contain",
                  display: "block",
                }}
              />
              <Box
                sx={{
                  borderLeft: 1,
                  borderColor: "divider",
                  pl: 2.5,
                  display: { xs: "none", sm: "flex" },
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  sx={{
                    color: "primary.main",
                    lineHeight: 1.2,
                    fontSize: "1.2rem",
                  }}
                >
                  FMP Reconhece
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: mode === "light" ? "text.secondary" : "#9ca3af",
                    fontSize: "0.78rem",
                    fontWeight: 500,
                    lineHeight: 1.2,
                  }}
                >
                  Sistema de Reconhecimento Facial
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.5} alignItems="center">
              <Button
                variant="text"
                color="inherit"
                startIcon={<Group fontSize="small" />}
                onClick={() => setDrawerOpen(true)}
                sx={{
                  bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                  color: mode === "light" ? "#212529" : "#f8f9fa",
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  px: 2,
                  py: 0.8,
                  borderRadius: 2.5,
                  "&:hover": {
                    bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                  },
                }}
              >
                Cadastros
                <Chip
                  label={persons.length}
                  size="small"
                  color="primary"
                  sx={{ ml: 1, height: 20, fontSize: "0.75rem", fontWeight: "bold" }}
                />
              </Button>

              <Tooltip title={mode === "dark" ? "Mudar para Modo Claro" : "Mudar para Modo Escuro"}>
                <IconButton
                  color="inherit"
                  onClick={toggleColorMode}
                  sx={{
                    bgcolor: mode === "light" ? "#f1f3f5" : "#1e1e1e",
                    color: mode === "light" ? "#212529" : "#f8f9fa",
                    borderRadius: 2.5,
                    p: 1.1,
                    "&:hover": {
                      bgcolor: mode === "light" ? "#e9ecef" : "#2a2a2a",
                    },
                  }}
                >
                  {mode === "dark" ? <Brightness7 fontSize="small" /> : <Brightness4 fontSize="small" />}
                </IconButton>
              </Tooltip>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Conteúdo Principal */}
      <Container maxWidth="sm" sx={{ py: 4, flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
        {state === "camera" && (
          <>
            <CameraCapture
              onCapture={() => {}}
              onMultiCapture={handleMultiCapture}
              scanning={scanning}
              faceResults={faceResults}
            />

            {faceResults.length > 0 && (
              <Stack spacing={2} sx={{ mt: 1 }}>
                {knownFaces.map((r, i) => (
                  <Paper
                    key={i}
                    elevation={0}
                    sx={{
                      p: 2,
                      display: "flex",
                      alignItems: "center",
                      gap: 2,
                      border: 1,
                      borderColor: "divider",
                      borderLeft: 5,
                      borderLeftColor: "success.main",
                      borderRadius: 2,
                    }}
                  >
                    <Avatar
                      src={r.person!.imageSrc}
                      alt={r.person!.name}
                      sx={{ width: 56, height: 56, border: 1, borderColor: "divider" }}
                    />
                    <Box sx={{ flex: 1 }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {r.person!.name}
                        </Typography>
                        <CheckCircle color="success" fontSize="small" />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        Similaridade biométrica: {distanceToSimilarityPercent(r.distance)}%
                      </Typography>
                    </Box>
                  </Paper>
                ))}

                {unknownFaces.map((_, i) => (
                  <Paper
                    key={`unknown-${i}`}
                    elevation={0}
                    sx={{
                      p: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                      border: 1,
                      borderColor: "divider",
                      borderLeft: 5,
                      borderLeftColor: "error.main",
                      borderRadius: 2,
                    }}
                  >
                    <Box>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="subtitle1" fontWeight="bold" color="error.main">
                          Rosto Não Reconhecido
                        </Typography>
                        <WarningAmber color="error" fontSize="small" />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        Pessoa não cadastrada na base
                      </Typography>
                    </Box>
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      startIcon={<PersonAdd />}
                      onClick={() => setState("register")}
                      sx={{ borderRadius: 2 }}
                    >
                      Cadastrar
                    </Button>
                  </Paper>
                ))}

                <Button
                  variant="outlined"
                  color="primary"
                  onClick={reset}
                  fullWidth
                  sx={{ borderRadius: 2, py: 1 }}
                >
                  Nova Leitura Facial
                </Button>
              </Stack>
            )}
          </>
        )}

        {state === "result" && (
          <Paper
            elevation={0}
            sx={{
              p: 4,
              textAlign: "center",
              border: 1,
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <Typography variant="h6" gutterBottom fontWeight="bold">
              Nenhum rosto identificado
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Posicione o rosto dentro da área demarcada da câmera com iluminação frontal adequada.
            </Typography>
            <Button variant="contained" color="primary" onClick={reset} sx={{ borderRadius: 2 }}>
              Tentar Novamente
            </Button>
          </Paper>
        )}

        {state === "register" && capturedImage && (
          <QuickRegister
            capturedImage={capturedImage}
            onRegister={handleRegister}
            onCancel={() => setState("camera")}
          />
        )}
      </Container>

      {/* Drawer de Base de Cadastros */}
      <PersonDatabaseDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        persons={persons}
        onRemovePerson={removePerson}
      />

      {/* Rodapé Clean */}
      <Box
        component="footer"
        sx={{
          py: 2.5,
          textAlign: "center",
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Typography variant="caption" color="text.secondary">
          Faculdade Municipal de Palhoça - Sistema de Reconhecimento Facial
        </Typography>
      </Box>
    </Box>
  );
}
