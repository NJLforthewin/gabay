import React from 'react';
import { Paper, Stack, TextField, Typography, Button } from '@mui/material';
import { useLanguage } from '../../context/LanguageContext';

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onExportClick?: () => void;
}

const DateRangePicker: React.FC<DateRangePickerProps> = ({ startDate, endDate, onStartDateChange, onEndDateChange, onExportClick }) => {
  const { t } = useLanguage();
  
  return (
    <Paper elevation={3} sx={{ p: 2, borderRadius: 3 }}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Typography variant="h6" component="h2" sx={{ fontWeight: 'bold' }}>
          {t('common.dateRange')}:
        </Typography>
        <TextField
          label={t('common.startDate')}
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          InputLabelProps={{
            shrink: true,
          }}
        />
        <TextField
          label={t('common.endDate')}
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          InputLabelProps={{
            shrink: true,
          }}
        />
        <Button variant="outlined" color="primary" sx={{ ml: 1 }} onClick={onExportClick}>
          {t('common.export')}
        </Button>
      </Stack>
    </Paper>
  );
};

export default DateRangePicker;
