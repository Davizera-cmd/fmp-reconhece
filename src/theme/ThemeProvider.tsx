import React, { createContext, useContext, useMemo, useState } from "react";
import { ThemeProvider as MuiThemeProvider, createTheme, PaletteMode, CssBaseline } from "@mui/material";

interface ColorModeContextType {
  mode: PaletteMode;
  toggleColorMode: () => void;
}

const ColorModeContext = createContext<ColorModeContextType>({
  mode: "light",
  toggleColorMode: () => {},
});

export const useColorMode = () => useContext(ColorModeContext);

export const FMPThemeModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<PaletteMode>("light");

  const colorMode = useMemo(
    () => ({
      mode,
      toggleColorMode: () => {
        setMode((prevMode) => (prevMode === "light" ? "dark" : "light"));
      },
    }),
    [mode]
  );

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            // #3B5998: Azul oficial idêntico tanto no modo claro quanto no escuro
            main: "#3B5998",
            light: "#5b79b8",
            dark: "#263e70",
            contrastText: "#ffffff",
          },
          secondary: {
            main: "#1488CA",
            contrastText: "#ffffff",
          },
          error: {
            main: mode === "light" ? "#d32f2f" : "#f44336",
          },
          success: {
            main: mode === "light" ? "#2e7d32" : "#4caf50",
          },
          background: {
            // Modo escuro estritamente em tons de preto e cinza neutro
            default: mode === "light" ? "#f4f6f8" : "#121212",
            paper: mode === "light" ? "#ffffff" : "#1e1e1e",
          },
          text: {
            primary: mode === "light" ? "#1f2937" : "#f3f4f6",
            secondary: mode === "light" ? "#4b5563" : "#9ca3af",
          },
          divider: mode === "light" ? "#e5e7eb" : "#2d2d2d",
        },
        typography: {
          fontFamily: "Arial, sans-serif",
          h1: {
            fontFamily: "Arial, sans-serif",
            fontWeight: 700,
          },
          h2: {
            fontFamily: "Arial, sans-serif",
            fontWeight: 700,
          },
          h6: {
            fontFamily: "Arial, sans-serif",
            fontWeight: 700,
          },
          button: {
            fontWeight: 700,
            textTransform: "none",
          },
        },
        shape: {
          borderRadius: 8,
        },
        components: {
          MuiPaper: {
            defaultProps: {
              elevation: 0,
            },
            styleOverrides: {
              root: {
                backgroundImage: "none",
                boxShadow: "none !important",
              },
            },
          },
          MuiCard: {
            defaultProps: {
              elevation: 0,
            },
            styleOverrides: {
              root: {
                boxShadow: "none !important",
              },
            },
          },
          MuiButton: {
            defaultProps: {
              disableElevation: true,
            },
            styleOverrides: {
              root: {
                boxShadow: "none !important",
              },
            },
          },
          MuiAppBar: {
            defaultProps: {
              elevation: 0,
            },
            styleOverrides: {
              root: {
                boxShadow: "none !important",
              },
            },
          },
        },
      }),
    [mode]
  );

  return (
    <ColorModeContext.Provider value={colorMode}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ColorModeContext.Provider>
  );
};
