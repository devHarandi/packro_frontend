import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Container,
  Grid,
  Card,
  CardContent,
  Snackbar,
  Alert,
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import Header from '@/components/common/Header';
import CustomBottomNavigation from '@/components/common/CustomBottomNavigation';
import AppFrame from '@/components/common/AppFrame';

export default function About() {
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const router = useRouter();

  // مدیریت بستن Snackbar
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  return (
    <AppFrame>
      <Header title="پکرو - درباره ما" />
      
      <Box sx={{
        textAlign: 'right',
        minHeight: '100%',
        overflowY: 'auto',
        pb: 10,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#f5f5f5',
        direction: 'rtl',
        p: 2,
      }}>
        <Container maxWidth="lg">
          {/* Introduction Section */}
          <Box sx={{ py: 4 }}>
            <Typography 
              variant="h4" 
              sx={{ 
                fontFamily: 'IranYekan, sans-serif',
                color: '#001A39',
                fontWeight: 'bold',
                textAlign: 'right',
                mb: 2,
                fontSize: { xs: 24, md: 36 }
              }}
            >
              درباره پکرو
            </Typography>
            <Typography 
              variant="body1" 
              sx={{ 
                fontFamily: 'IranYekan, sans-serif',
                color: '#666',
                textAlign: 'right',
                mb: 4,
                lineHeight: 1.7,
                fontSize: { xs: 16, md: 18 }
              }}
            >
              پکرو یک پلتفرم هوشمند حمل و نقل است که با هدف ارائه خدمات سریع، امن، و مقرون‌به‌صرفه طراحی شده است. ما با بهره‌گیری از فناوری‌های پیشرفته، تجربه‌ای بی‌نظیر در ارسال و دریافت بسته‌ها برای شما فراهم می‌کنیم. تیم پکرو متعهد به ارائه بهترین خدمات به مشتریان و همکاران خود است.
            </Typography>
          </Box>

          {/* Contact Information Section */}
          <Box sx={{ py: 4 }}>
            <Typography 
              variant="h4" 
              sx={{ 
                fontFamily: 'IranYekan, sans-serif',
                color: '#001A39',
                fontWeight: 'bold',
                textAlign: 'right',
                mb: 2,
                fontSize: { xs: 24, md: 36 }
              }}
            >
              اطلاعات تماس
            </Typography>
            <Grid container spacing={4} justifyContent="center">
              <Grid size={6}>
                <Card sx={{ 
                  p: 4, 
                  borderRadius: '16px', 
                  boxShadow: 3, 
                  backgroundColor: '#FBFBFB' 
                }}>
                  <CardContent sx={{ p: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
                      <LocationOnIcon sx={{ color: '#001A39', fontSize: 28 }} />
                      <Typography variant="h6" sx={{ fontFamily: 'IranYekan, sans-serif', color: '#001A39', fontWeight: 600 }}>
                        آدرس
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'IranYekan, sans-serif', color: '#666', mb: 4, lineHeight: 1.7, pr: 4.5, textAlign: 'right' }}>
                      جنت آباد - شاهین شمالی - جنب معاینه فنی آبشناسان - لاله هشتم - کوچه شبنم - پلاک ۴
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
                      <PhoneIcon sx={{ color: '#001A39', fontSize: 28 }} />
                      <Typography variant="h6" sx={{ fontFamily: 'IranYekan, sans-serif', color: '#001A39', fontWeight: 600 }}>
                        شماره تماس
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'IranYekan, sans-serif', color: '#666', direction: 'ltr', pr: 4.5, textAlign: 'right' }}>
                      021-44411332
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
                      <EmailIcon sx={{ color: '#001A39', fontSize: 28 }} />
                      <Typography variant="h6" sx={{ fontFamily: 'IranYekan, sans-serif', color: '#001A39', fontWeight: 600 }}>
                        ایمیل
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontFamily: 'IranYekan, sans-serif', color: '#666', direction: 'ltr', pr: 4.5, textAlign: 'right' }}>
                      info@packsro.ir
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </Container>

        <CustomBottomNavigation />

        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={3000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleCloseSnackbar}
            severity={snackbar.severity}
            sx={{
              fontFamily: 'IranYekan, sans-serif',
              bgcolor: snackbar.severity === 'error' ? '#ffebee' : '#001A39',
              color: snackbar.severity === 'error' ? '#E53935' : '#fff',
              '& .MuiAlert-icon': {
                color: snackbar.severity === 'error' ? '#E53935' : '#fff',
              },
              textAlign: 'right'
            }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </AppFrame>
  );
}