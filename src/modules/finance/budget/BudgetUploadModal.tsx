import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { downLoad, get, post, postFile } from '../../../utils/ajax';
import { remoteRoutes } from '../../../data/constants';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ModalState = 'form' | 'picking-sheet' | 'previewing' | 'creating';

interface LocationGroup {
  id: number;
  name: string;
}

interface ParsedLineItem {
  accountCode: string;
  description: string;
  unitType: string;
  quantity: number | null;
  unitCost: number | null;
  budgetedAmount: number;
  previousYearExpenditure: number | null;
  assumptions: string | null;
}

interface PreviewData {
  lineItems: ParsedLineItem[];
  warnings: string[];
  sheetName: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const CURRENT_YEAR = new Date().getFullYear();
const FISCAL_YEAR_OPTIONS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1];
const MONTH_NAMES = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function fmt(n: number) {
  return n.toLocaleString();
}

function sectionLabel(item: ParsedLineItem): 'Income' | 'Capital Expenditure' | 'Expenditure' {
  if (item.accountCode.startsWith('Y')) return 'Income';
  if (item.accountCode.startsWith('A')) return 'Capital Expenditure';
  return 'Expenditure';
}

// ---------------------------------------------------------------------------
// Preview table
// ---------------------------------------------------------------------------

function PreviewTable({ lineItems, fiscalYear }: { lineItems: ParsedLineItem[]; fiscalYear: number }) {
  const sections: Array<'Income' | 'Expenditure' | 'Capital Expenditure'> = [
    'Income',
    'Expenditure',
    'Capital Expenditure',
  ];

  return (
    <TableContainer sx={{ maxHeight: 360 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>Code</TableCell>
            <TableCell>Description</TableCell>
            <TableCell align="center">Unit Type</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell align="right">Unit Cost</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell align="right">{fiscalYear - 1} Expenditure</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sections.map((section) => {
            const rows = lineItems.filter((i) => sectionLabel(i) === section);
            if (rows.length === 0) return null;
            const subtotal = rows.reduce((s, i) => s + i.budgetedAmount, 0);
            return (
              <>
                <TableRow key={section}>
                  <TableCell
                    colSpan={7}
                    sx={{ fontWeight: 700, bgcolor: 'grey.100', py: 0.5 }}
                  >
                    {section}
                  </TableCell>
                </TableRow>
                {rows.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>
                      {item.accountCode}
                    </TableCell>
                    <TableCell>{item.description}</TableCell>
                    <TableCell align="center" sx={{ fontSize: 12 }}>
                      {item.unitType}
                    </TableCell>
                    <TableCell align="right" sx={{ fontSize: 12 }}>
                      {item.quantity ?? '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontSize: 12 }}>
                      {item.unitCost != null ? fmt(item.unitCost) : '—'}
                    </TableCell>
                    <TableCell align="right">{fmt(item.budgetedAmount)}</TableCell>
                    <TableCell align="right">
                      {item.previousYearExpenditure != null ? fmt(item.previousYearExpenditure) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell colSpan={5} align="right" sx={{ fontWeight: 600, fontSize: 12 }}>
                    {section} subtotal
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    {fmt(subtotal)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------

export default function BudgetUploadModal({ open, onClose, onCreated }: Props) {
  const [state, setState] = useState<ModalState>('form');
  const [locations, setLocations] = useState<LocationGroup[]>([]);
  const [groupId, setGroupId] = useState('');
  const [fiscalYear, setFiscalYear] = useState(String(CURRENT_YEAR));
  const [fiscalYearStartMonth, setFiscalYearStartMonth] = useState('1');
  const [currency, setCurrency] = useState('UGX');
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    get(
      `${remoteRoutes.groups}?purpose=location`,
      (data: any) => {
        const flatten = (nodes: any[]): LocationGroup[] =>
          nodes.flatMap((n: any) => [
            { id: n.id, name: n.name },
            ...flatten(n.children ?? []),
          ]);
        setLocations(flatten(Array.isArray(data) ? data : []));
      },
      () => {},
    );
  }, [open]);

  function resetState() {
    setState('form');
    setFile(null);
    setSheets([]);
    setSelectedSheet('');
    setPreview(null);
    setError(null);
    setParsing(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleClose() {
    resetState();
    onClose();
  }

  // Fetched through the shared client so the request carries the bearer token;
  // a plain <a href> would navigate to the API unauthenticated.
  function handleDownloadTemplate() {
    setDownloading(true);
    downLoad(`${remoteRoutes.budgetSheetTemplate}?fiscalYear=${fiscalYear}`, (data: Blob) => {
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `WHM-Budget-Template-${fiscalYear}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }).finally(() => setDownloading(false));
  }

  function sendParseRequest(sheetName?: string) {
    if (!file) return;
    setParsing(true);
    setError(null);

    const fd = new FormData();
    fd.append('file', file);

    const url = sheetName
      ? `${remoteRoutes.budgetParseSheet}?sheetName=${encodeURIComponent(sheetName)}`
      : remoteRoutes.budgetParseSheet;

    postFile(
      url,
      fd,
      (data: any) => {
        setParsing(false);
        if (data.sheets) {
          setSheets(data.sheets);
          setSelectedSheet(data.sheets[0] ?? '');
          setState('picking-sheet');
        } else {
          setPreview(data as PreviewData);
          setState('previewing');
        }
      },
      (_err: any, res: any) => {
        setParsing(false);
        setError(res?.data?.message ?? 'Failed to parse the file.');
      },
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setError(null);
    setPreview(null);
    setSheets([]);
  }

  function handleParse() {
    if (!file) { setError('Please select a file.'); return; }
    if (!groupId) { setError('Please select a location.'); return; }
    sendParseRequest();
  }

  function handleSheetConfirm() {
    sendParseRequest(selectedSheet);
  }

  function handleConfirmCreate() {
    if (!preview || !groupId) return;
    setState('creating');

    post(
      remoteRoutes.budgets,
      {
        groupId: parseInt(groupId, 10),
        fiscalYear: parseInt(fiscalYear, 10),
        fiscalYearStartMonth: parseInt(fiscalYearStartMonth, 10),
        currency,
        lineItems: preview.lineItems.map((item, idx) => ({
          accountCode: item.accountCode,
          description: item.description,
          unitType: item.unitType,
          quantity: item.quantity ?? undefined,
          unitCost: item.unitCost ?? undefined,
          budgetedAmount: item.budgetedAmount,
          previousYearExpenditure: item.previousYearExpenditure ?? undefined,
          assumptions: item.assumptions ?? undefined,
          sortOrder: idx,
        })),
      },
      () => {
        toast.success('Budget created from sheet.');
        resetState();
        onCreated();
        onClose();
      },
      (_err: any, res: any) => {
        setState('previewing');
        setError(res?.data?.message ?? 'Failed to create the budget.');
      },
    );
  }

  const selectedLocation = locations.find((l) => String(l.id) === groupId) ?? null;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Upload Budget from Sheet
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          Download the{' '}
          <Link
            component="button"
            type="button"
            color="inherit"
            onClick={handleDownloadTemplate}
            disabled={downloading}
            sx={{ font: 'inherit', verticalAlign: 'baseline' }}
          >
            {fiscalYear} WHM Budget Template
          </Link>
          , fill it in, then upload it here.
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* ── FORM state ────────────────────────────────────────────── */}
        {(state === 'form' || state === 'picking-sheet') && (
          <Stack spacing={2}>
            <Autocomplete
              options={locations}
              getOptionLabel={(o) => o.name}
              value={selectedLocation}
              onChange={(_, v) => setGroupId(v ? String(v.id) : '')}
              renderInput={(params) => (
                <TextField {...params} label="Location" size="small" required />
              )}
            />

            <Stack direction="row" spacing={2}>
              <FormControl size="small" sx={{ flex: 1 }}>
                <InputLabel>Fiscal Year</InputLabel>
                <Select
                  value={fiscalYear}
                  label="Fiscal Year"
                  onChange={(e) => setFiscalYear(e.target.value)}
                >
                  {FISCAL_YEAR_OPTIONS.map((y) => (
                    <MenuItem key={y} value={String(y)}>{y}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ flex: 1 }}>
                <InputLabel>Year Starts</InputLabel>
                <Select
                  value={fiscalYearStartMonth}
                  label="Year Starts"
                  onChange={(e) => setFiscalYearStartMonth(e.target.value)}
                >
                  {MONTH_NAMES.slice(1).map((m, i) => (
                    <MenuItem key={i + 1} value={String(i + 1)}>{m}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Currency"
                size="small"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                sx={{ flex: 1 }}
                inputProps={{ maxLength: 3 }}
              />
            </Stack>

            <Box>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <Stack direction="row" spacing={1} alignItems="center">
                <Button
                  variant="outlined"
                  startIcon={<UploadIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  size="small"
                >
                  Choose File
                </Button>
                <Typography variant="body2" color={file ? 'text.primary' : 'text.secondary'}>
                  {file ? file.name : 'No file chosen'}
                </Typography>
              </Stack>
            </Box>

            {/* Sheet picker — only shown when server returned multiple sheets */}
            {state === 'picking-sheet' && sheets.length > 0 && (
              <>
                <Divider />
                <Alert severity="info">
                  This workbook has multiple sheets. Select the one containing the budget.
                </Alert>
                <FormControl size="small" fullWidth>
                  <InputLabel>Sheet</InputLabel>
                  <Select
                    value={selectedSheet}
                    label="Sheet"
                    onChange={(e) => setSelectedSheet(e.target.value)}
                  >
                    {sheets.map((s) => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </>
            )}
          </Stack>
        )}

        {/* ── PREVIEWING state ──────────────────────────────────────── */}
        {state === 'previewing' && preview && (
          <Stack spacing={2}>
            {preview.warnings.length > 0 && (
              <Alert severity="warning">
                <Typography variant="body2" fontWeight={600} mb={0.5}>
                  {preview.warnings.length} warning{preview.warnings.length > 1 ? 's' : ''}
                </Typography>
                {preview.warnings.map((w, i) => (
                  <Typography key={i} variant="body2">• {w}</Typography>
                ))}
              </Alert>
            )}

            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography variant="subtitle2" color="text.secondary">
                Sheet: {preview.sheetName}
              </Typography>
              <Typography variant="subtitle2" color="text.secondary">
                {preview.lineItems.length} line item{preview.lineItems.length !== 1 ? 's' : ''}
              </Typography>
            </Stack>

            {preview.lineItems.length === 0 ? (
              <Alert severity="error">
                No items were parsed from this sheet. Review the warnings above and check
                that the file matches the WHM budget template format.
              </Alert>
            ) : (
              <PreviewTable lineItems={preview.lineItems} fiscalYear={Number(fiscalYear)} />
            )}

            <Button
              variant="text"
              size="small"
              sx={{ alignSelf: 'flex-start' }}
              onClick={() => { setState('form'); setPreview(null); }}
            >
              ← Choose a different file or sheet
            </Button>
          </Stack>
        )}

        {/* ── CREATING state ────────────────────────────────────────── */}
        {state === 'creating' && (
          <Box display="flex" justifyContent="center" alignItems="center" py={6} gap={2}>
            <CircularProgress size={24} />
            <Typography>Creating budget…</Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={state === 'creating'}>
          Cancel
        </Button>

        {state === 'form' && (
          <Button
            variant="contained"
            onClick={handleParse}
            disabled={parsing || !file}
            startIcon={parsing ? <CircularProgress size={16} /> : undefined}
          >
            {parsing ? 'Parsing…' : 'Parse Sheet'}
          </Button>
        )}

        {state === 'picking-sheet' && (
          <Button
            variant="contained"
            onClick={handleSheetConfirm}
            disabled={parsing || !selectedSheet}
            startIcon={parsing ? <CircularProgress size={16} /> : undefined}
          >
            {parsing ? 'Parsing…' : 'Use This Sheet'}
          </Button>
        )}

        {state === 'previewing' && preview && preview.lineItems.length > 0 && (
          <Button
            variant="contained"
            onClick={handleConfirmCreate}
            startIcon={<DownloadIcon />}
          >
            Confirm & Create Budget
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
