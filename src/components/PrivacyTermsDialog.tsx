import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Stack,
  Divider,
  Box,
  Link,
} from "@mui/material";
import { Security, Delete } from "@mui/icons-material";

interface PrivacyTermsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyTermsDialog({ open, onClose }: PrivacyTermsDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800, display: "flex", alignItems: "center", gap: 1, color: "primary.main" }}>
        <Security color="primary" />
        Termos de Uso e Privacidade — LGPD
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem" }} gutterBottom>
              1. Finalidade e Base Legal (Art. 11, I, LGPD)
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              O sistema <strong>FMP Reconhece</strong> é um protótipo estritamente acadêmico desenvolvido no
              âmbito da Faculdade Municipal de Palhoça (FMP). O tratamento de dados biométricos (dados pessoais
              sensíveis) ocorre exclusivamente mediante o consentimento livre, específico e destacado do titular,
              com o único objetivo de demonstrar a viabilidade técnica de autenticação biométrica institucional.
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem" }} gutterBottom>
              2. Dados Coletados
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              Em estrita conformidade com a LGPD (Lei nº 13.709/2018), são armazenados apenas os dados essenciais para o funcionamento do protótipo:
            </Typography>
            <Typography component="ul" variant="body2" color="text.secondary" sx={{ pl: 2, mt: 0.5 }}>
              <li><strong>Nome Completo:</strong> utilizado unicamente para identificar o titular após o reconhecimento.</li>
              <li><strong>Fotografia Facial:</strong> utilizada pelo administrador para validação visual antes da aprovação do cadastro.</li>
              <li><strong>Vetor Biométrico:</strong> representação matemática numérica (128 posições) utilizada para comparação facial.</li>
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              * Não são vinculados ao cadastro dados de localização, histórico de navegação ou outros dados sensíveis adicionais.
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem" }} gutterBottom>
              3. Armazenamento, Infraestrutura e Segurança
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              O reconhecimento é executado de forma privada no servidor da aplicação. As fotografias e vetores
              biométricos não são expostos publicamente na rede, sendo o acesso a esses dados restrito aos
              administradores autenticados. Para permitir o acompanhamento do cadastro, apenas o nome informado
              e o status da solicitação (pendente ou aprovado) podem ser exibidos na listagem pública do protótipo.
              Os dados não são compartilhados com terceiros para fins comerciais, sendo hospedados exclusivamente
              em infraestrutura de nuvem segura (Google Cloud/Firebase na região de São Paulo e Vercel) para
              operação técnica do sistema.
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.05rem", display: "flex", alignItems: "center", gap: 0.8 }} gutterBottom>
              4. Retenção, Revogação e Direito de Eliminação (Art. 15 e Art. 18, LGPD)
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="justify">
              Os registros permanecem armazenados enquanto o protótipo estiver ativo para fins acadêmicos e de
              demonstração, ou até que o titular revogue o consentimento e solicite a exclusão. O titular pode
              exercer o direito de revogação e pedir a eliminação imediata e definitiva de seus dados a qualquer
              momento pelo e-mail{" "}
              <Link href="mailto:daviamorimdelima3@gmail.com" sx={{ fontWeight: 600 }}>
                daviamorimdelima3@gmail.com
              </Link>
              . Ao rejeitar uma solicitação ou excluir um usuário no painel administrativo, o documento é
              permanentemente retirado do banco de dados.
            </Typography>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          variant="contained"
          disableElevation
          sx={{ borderRadius: 2, px: 3, textTransform: "none", fontWeight: 600 }}
        >
          Entendido
        </Button>
      </DialogActions>
    </Dialog>
  );
}
