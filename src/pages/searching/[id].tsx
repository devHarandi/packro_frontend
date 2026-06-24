import AppFrame from '@/components/common/AppFrame';
import Header from '@/components/common/Header';
import { Box, Typography, Button, LinearProgress, Snackbar, Alert } from '@mui/material';
import { styled, keyframes } from '@mui/material/styles';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { getOrder } from '@/services/order';
import { Order } from '@/types/order';

// انیمیشن حرکت کامیون در محدوده صفحه
const moveVehicle = keyframes`
  0% { transform: translateX(80%) scale(1); }
  50% { transform: translateX(0%) scale(1.1); }
  100% { transform: translateX(-80%) scale(1); }
`;

const AnimatedVehicle = styled('img')({
  width: '120px',
  height: '100px',
  animation: `${moveVehicle} 4s ease-in-out infinite`,
  filter: 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.2))',
});

// استایل نوار پیشرفت
const ProgressBar = styled(LinearProgress)(({ theme }) => ({
  width: '100%',
  maxWidth: '300px',
  height: '8px',
  borderRadius: '4px',
  backgroundColor: '#e5e7eb',
  '& .MuiLinearProgress-bar': {
    background: 'linear-gradient(90deg, #001A39, #003087)',
  },
}));

// پیام‌های پویا
const dynamicMessages = [
  'در حال یافتن نزدیک‌ترین حمل کننده...',
  'اطمینان از بهترین مسیر برای بار شما...',
  'با پکرو، بار شما به‌موقع می‌رسد!',
  'حمل‌ونقل ایمن و سریع با پکرو...',
];

export default function Searching() {
  const [currentMessage, setCurrentMessage] = useState(0);
  const [error, setError] = useState<string>('');
  const [openSnackbar, setOpenSnackbar] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [order, setOrder] = useState<Order | null>(null);
  const params = useParams();
  const orderId = params && typeof params.id === 'string' && !isNaN(parseInt(params.id, 10)) ? parseInt(params.id, 10) : null;
  const router = useRouter();

  // تغییر پیام‌ها هر ۳ ثانیه
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentMessage((prev) => (prev + 1) % dynamicMessages.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // بررسی دوره‌ای (Polling) وضعیت سفارش
  useEffect(() => {
    if (!orderId) {
      setError('شناسه سفارش نامعتبر است');
      setOpenSnackbar(true);
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setIsLoading(true);
        const orderResponse = await getOrder(orderId);
        setOrder(orderResponse.data);
        if (orderResponse.data?.status !== 'pending') {
          setOpenSnackbar(true);
          setError('سفارش شما آماده است! در حال انتقال به صفحه جزئیات...');
          setTimeout(() => {
            router.push(`/orderdetail/${orderResponse.data.id}`);
          }, 5000); // ۲ ثانیه تأخیر برای نمایش اعلان
        }
      } catch (err: any) {
        if (err.response?.status === 403) {
          setError('شما اجازه انجام این دستور را ندارید.');
          setOpenSnackbar(true);
          setTimeout(() => {
            router.push('/login');
          }, 2000);
        } else {
          setError(err.response?.data?.message || 'خطا در بارگذاری داده‌ها');
          setOpenSnackbar(true);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchData(); // بارگذاری اولیه
    const interval = setInterval(fetchData, 5000); // Polling هر ۵ ثانیه
    return () => clearInterval(interval); // پاکسازی هنگام خروج
  }, [orderId, router]);

  return (
    <AppFrame>
      <Header title="جستجو برای حمل‌کننده" />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: '100vh',
          py: 8,
          px: 0,
          bgcolor: 'linear-gradient(180deg, #f3f4f6 0%, #e5e7eb 100%)',
          direction: 'rtl',
          textAlign: 'center',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* عنوان پویا */}
        <Typography
          variant="h5"
          sx={{
            fontWeight: 'bold',
            color: '#1f2937',
            mb: 4,
            animation: 'fadeIn 1s ease-in',
            maxWidth: '90%',
            '@keyframes fadeIn': {
              '0%': { opacity: 0 },
              '100%': { opacity: 1 },
            },
          }}
        >
          {dynamicMessages[currentMessage]}
        </Typography>

        {/* نوار پیشرفت */}
        <ProgressBar variant="indeterminate" sx={{ mb: 8 }} />

        {/* انیمیشن کامیون */}
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            maxWidth: '100%',
            overflow: 'hidden',
          }}
        >
          <AnimatedVehicle
            src="/images/logo.svg" // جایگزین با آیکون کامیون
            alt="کامیون پکرو"
          />
        </Box>

        {/* توضیحات */}
        <Typography
          variant="body1"
          sx={{
            color: '#4b5563',
            maxWidth: '90%',
            mx: 'auto',
            mb: 8,
            lineHeight: 1.6,
            fontSize: '1.1rem',
          }}
        >
          پکرو با بهره‌گیری از فناوری پیشرفته، سریع‌ترین و ایمن‌ترین حمل‌کننده را برای بار شما پیدا می‌کند. کافی است منتظر بمانید تا حمل کننده به شما اختصاص یابد!
        </Typography>

        {/* دکمه مشاهده جزئیات سفارش */}
        <Button
          variant="contained"
          onClick={() => router.push(`/orderdetail/${orderId}`)}
          disabled={isLoading || !orderId} // غیرفعال در صورت لودینگ یا نامعتبر بودن orderId
          sx={{
            mt: 2,
            background: 'linear-gradient(90deg, #001A39, #003087)',
            color: '#fff',
            padding: '16px',
            borderRadius: '12px',
            textTransform: 'none',
            fontFamily: 'IranYekan, sans-serif',
            fontWeight: 'bold',
            fontSize: '1.1rem',
            transition: 'transform 0.3s ease, box-shadow 0.3s ease',
            width: '100%',
            maxWidth: '300px',
            '&:hover': {
              background: 'linear-gradient(90deg, #003087, #005bb5)',
              transform: 'scale(1.05)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            },
            '&:disabled': {
              backgroundColor: '#cccccc',
            },
          }}
        >
          مشاهده جزئیات سفارش
        </Button>

        {/* اعلان */}
        <Snackbar
          open={openSnackbar}
          autoHideDuration={6000}
          onClose={() => setOpenSnackbar(false)}
        >
          <Alert
            severity={error.includes('خطا') ? 'error' : 'success'}
            onClose={() => setOpenSnackbar(false)}
          >
            {error}
          </Alert>
        </Snackbar>
      </Box>
    </AppFrame>
  );
}