import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Stepper,
  Step,
  StepLabel,
  StepConnector,
  Button,
  Snackbar,
  Alert,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { Check } from '@mui/icons-material';
import Header from '@/components/common/Header';
import AppFrame from '@/components/common/AppFrame';
import CustomBottomNavigation from '@/components/common/CustomBottomNavigation';
import { getOrders } from '@/services/order';
import { Order } from '@/types/order';
import styles from '../components/feature/styles/Home.module.css';

// فرض می‌کنیم persian-date نصب شده است
import PersianDate from 'persian-date';

// تابع برای تبدیل تاریخ به شمسی
const formatPersianDate = (dateStr: string) => {
  try {
    const date = new PersianDate(new Date(dateStr));
    return date.format('D MMMM YYYY HH:mm'); // مثلاً: سوم خرداد ۱۴۰۴
  } catch {
    return dateStr; // در صورت خطا، تاریخ اصلی
  }
};

// تابع برای دریافت تاریخ و ساعت فعلی به صورت شمسی
const getCurrentPersianDateTime = () => {
  const now = new PersianDate();
  return now.format('D MMMM YYYY, HH:mm:ss'); // مثلاً: سوم خرداد ۱۴۰۴، ۱۲:۳۰:۴۵
};

// تعریف مراحل استپر بر اساس status
const steps = ['ثبت مرسوله', 'تایید جمع‌آوری', 'تحویل به پکرو', 'تحویل به شرکت'];

const getActiveStep = (status: string): number => {
  // فرض می‌کنیم statusهای ممکن این‌ها هستند
  const statusMap: { [key: string]: number } = {
    pending: 0,
    collected: 1,
    transferred_to_pakro: 2,
    delivered: 3,
  };
  return statusMap[status] || 0; // پیش‌فرض: pending
};

// Custom Stepper Connector
const CustomConnector = styled(StepConnector)(({ theme }) => ({
  '& .MuiStepConnector-line': {
    borderColor: '#e0e0e0',
    borderTopWidth: 2,
    borderRadius: 1,
    backgroundColor: '#e0e0e0',
    height: 2,
    border: 0,
  },
  '&.Mui-completed .MuiStepConnector-line': {
    backgroundColor: '#4caf50',
  },
  '&.Mui-active .MuiStepConnector-line': {
    backgroundColor: '#4caf50',
  },
  '&.MuiStepConnector-root': {
    right: 'calc(-50% + 12px)',
    left: 'calc(50% + 12px)',
    top: 12,
  },
}));

// Custom Step Icon
const CustomStepIcon = styled('div')<{ active?: boolean; completed?: boolean }>(({ theme, active, completed }) => ({
  width: 24,
  height: 24,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: completed || active ? '#4caf50' : '#e0e0e0',
  color: completed || active ? '#fff' : '#999',
  fontSize: '0.75rem',
  fontWeight: 'bold',
  boxShadow: theme.shadows[2],
  transition: 'all 0.3s ease',
  zIndex: 2,
  position: 'relative',
}));

// کامپوننت StepIcon
function StepIcon(props: { active?: boolean; completed?: boolean; className?: string }) {
  const { completed, active, className } = props;

  return (
    <CustomStepIcon active={active} completed={completed} className={className}>
      {completed ? <Check style={{ fontSize: '14px' }} /> : null}
    </CustomStepIcon>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string>('');
  const [openSnackbar, setOpenSnackbar] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const router = useRouter();

  // بارگذاری سفارشات
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setIsLoading(true);
        const response = await getOrders();
        setOrders(response.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'خطا در بارگذاری سفارشات');
        setOpenSnackbar(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, []);

  // مدیریت بستن Toast
  const handleCloseSnackbar = () => {
    setOpenSnackbar(false);
    setError('');
  };

  // هندلر کلیک روی دکمه جزئیات
  const handleDetailsClick = (orderId: number,status:string) => {
    if(status == 'pending')
    {
      router.push(`/searching/${orderId}`);  
    }
    else
    {
      router.push(`/orderdetail/${orderId}`);
    }
  };

  return (
    <AppFrame>
      <Header title="پکرو - سفارشات من" />
      <Box
        className={styles.container}
        sx={{
          textAlign: 'right',
          minHeight: '100vh',
          overflowY: 'auto',
          pb: 10,
          pt: 2,
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#f5f5f5',
          direction: 'rtl',
        }}
      >

        <Box sx={{ p: 1, flex: 1 }}>
          {isLoading ? (
            <Typography sx={{ textAlign: 'center', fontFamily: 'IranYekan, sans-serif' }}>
              در حال بارگذاری...
            </Typography>
          ) : orders.length === 0 ? (
            <Typography sx={{ textAlign: 'center', fontFamily: 'IranYekan, sans-serif' }}>
              سفارشی یافت نشد
            </Typography>
          ) : (
            orders.map((order) => (
              <Card
                key={order.id}
                elevation={8}
                sx={{
                  borderRadius: 4,
                  background: 'linear-gradient(180deg, #E5E9ED 0%, #001A39 100%)',
                  color: 'white',
                  overflow: 'visible',
                  mb: 2,
                }}
              >
                <CardContent sx={{ p: 1 }}>
                  {/* Header Section */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="body2" sx={{ color: '#595959', mb: 0.5, fontFamily: 'IranYekan, sans-serif' }}>
                        مرسوله ارسالی
                      </Typography>
                      <Typography variant="h6" sx={{ fontFamily: 'monospace', color: '#000000' }}>
                        #p-{order.id}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 500, mb: 0.5, fontSize: '14px', color: '#000000', fontFamily: 'IranYekan, sans-serif' }}>
                        {formatPersianDate(order.created_at)}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Order Details */}
                  <Box sx={{ mb: 4, textAlign: 'right' }}>
                    <Typography sx={{ fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                      آدرس: {order.address_details}
                    </Typography>
                    <Typography sx={{ fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                      نوع باربری: {order.carrier_type_title}
                    </Typography>
                  </Box>

                  {/* Progress Stepper */}
                  <Box
                    sx={{
                      mb: 6,
                      direction: 'rtl',
                      px: 2,
                      backgroundColor: '#001A39ED',
                      p: '10px',
                      borderRadius: '26px',
                    }}
                  >
                    <Stepper
                      activeStep={getActiveStep(order.status)}
                      alternativeLabel
                      connector={<CustomConnector />}
                      sx={{
                        direction: 'rtl',
                        '& .MuiStepLabel-root': {
                          position: 'relative',
                        },
                        '& .MuiStepLabel-label': {
                          color: 'white',
                          fontWeight: 500,
                          fontSize: '0.6rem',
                          mt: 1.5,
                          textAlign: 'center',
                          maxWidth: '80px',
                          lineHeight: 1.2,
                          fontFamily: 'IranYekan, sans-serif',
                        },
                        '& .MuiStepLabel-label.Mui-completed': {
                          color: 'white',
                          fontWeight: 600,
                        },
                        '& .MuiStepLabel-label.Mui-active': {
                          color: 'white',
                          fontWeight: 600,
                        },
                        '& .MuiStep-root': {
                          flex: 1,
                          position: 'relative',
                        },
                        '& .MuiStep-root:first-of-type .MuiStepConnector-root': {
                          display: 'none',
                        },
                        '& .MuiStepConnector-root': {
                          position: 'absolute',
                          top: 12,
                          right: 'calc(-50% + 12px)',
                          left: 'calc(50% + 12px)',
                        },
                      }}
                    >
                      {steps.map((label, index) => (
                        <Step key={label} completed={index < getActiveStep(order.status)}>
                          <StepLabel StepIconComponent={StepIcon}>{label}</StepLabel>
                        </Step>
                      ))}
                    </Stepper>
                  </Box>

                  {/* Bottom Section */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ textAlign: 'left' }}>
                      <Typography sx={{ fontWeight: 'bold', fontSize: '16px', fontFamily: 'IranYekan, sans-serif' }}>
                        مبلغ {Number(order.total_amount).toLocaleString('fa-IR')} تومان
                      </Typography>
                    </Box>
                    <Button
                      variant="contained"
                      onClick={() => handleDetailsClick(order.id,order.status)}
                      sx={{
                        bgcolor: 'white',
                        color: '#1e293b',
                        fontWeight: 600,
                        px: 4,
                        py: 1.5,
                        borderRadius: 8,
                        boxShadow: 3,
                        '&:hover': {
                          bgcolor: '#f8fafc',
                          transform: 'translateY(-2px)',
                          boxShadow: 6,
                        },
                        transition: 'all 0.2s ease',
                        fontFamily: 'IranYekan, sans-serif',
                      }}
                    >
                      جزئیات بیشتر
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            ))
          )}
        </Box>

        

        {/* نمایش خطا به صورت Toast */}
        <Snackbar
          open={openSnackbar}
          autoHideDuration={6000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleCloseSnackbar}
            severity="error"
            sx={{
              fontFamily: 'IranYekan, sans-serif',
              bgcolor: '#ffebee',
              color: '#c62828',
              '& .MuiAlert-icon': {
                color: '#c62828',
              },
            }}
          >
            {error}
          </Alert>
        </Snackbar>
      </Box>
      <CustomBottomNavigation />
    </AppFrame>
  );
}