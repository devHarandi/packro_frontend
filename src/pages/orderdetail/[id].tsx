import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
  Modal,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { Check } from '@mui/icons-material';
import Header from '@/components/common/Header';
import AppFrame from '@/components/common/AppFrame';
import CustomBottomNavigation from '@/components/common/CustomBottomNavigation';
import Image from 'next/image';
import { getOrder, uploadOrderImage } from '@/services/order';
import { getProfile } from '@/services/user';
import { Order } from '@/types/order';
import { GetProfileResponse } from '@/types/user';
import styles from '../../components/feature/styles/Home.module.css';
import PersianDate from 'persian-date';

// Base URL برای تصاویر
const BASE_URL = 'https://packsro.ir/rest';

// تابع برای تبدیل تاریخ به شمسی
const formatPersianDate = (dateStr: string) => {
  try {
    const date = new PersianDate(new Date(dateStr));
    return date.format('D MMMM YYYY HH:mm'); // مثلاً: سوم خرداد ۱۴۰۴
  } catch {
    return dateStr; // در صورت خطا، تاریخ اصلی
  }
};

// تعریف مراحل استپر
const steps: string[] = ['ثبت مرسوله', 'تایید جمع‌آوری', 'تحویل به پکرو', 'تحویل به شرکت'];

const getActiveStep = (status: string): number => {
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
const CustomStepIcon = styled('div')<{ ownerState: { completed?: boolean; active?: boolean } }>(
  ({ theme, ownerState }) => ({
    width: 24,
    height: 24,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ownerState.completed || ownerState.active ? '#4caf50' : '#e0e0e0',
    color: ownerState.completed || ownerState.active ? '#fff' : '#999',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    boxShadow: theme.shadows[2],
    transition: 'all 0.3s ease',
    zIndex: 2,
    position: 'relative',
  })
);

// کامپوننت StepIcon
function StepIcon(props: { completed?: boolean; active?: boolean }) {
  const { completed, active } = props;

  return (
    <CustomStepIcon ownerState={{ completed, active }}>
      {completed ? <Check sx={{ fontSize: '14px' }} /> : null}
    </CustomStepIcon>
  );
}

export default function OrderDetail() {
  const [order, setOrder] = useState<Order | null>(null);
  const [canUpload, setCanUpload] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [openSnackbar, setOpenSnackbar] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [openImageModal, setOpenImageModal] = useState<boolean>(false);
  const router = useRouter();
  const params = useParams();
  const orderId = params && typeof params.id === 'string' && !isNaN(parseInt(params.id, 10)) ? parseInt(params.id, 10) : null;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // بارگذاری جزئیات سفارش و بررسی نقش کاربر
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
        const [orderResponse, profileResponse] = await Promise.all([
          getOrder(orderId),
          getProfile()
        ]);
        setOrder(orderResponse.data);

        // بررسی نقش‌های کاربر برای آپلود
        const roles = profileResponse.data.profile.roles;
        const hasCollectorOrAdmin = roles.some(role => role.name === 'Collector' || role.name === 'Admin');
        setCanUpload(hasCollectorOrAdmin);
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

    fetchData();
  }, [orderId, router]);

  // مدیریت بستن Toast
  const handleCloseSnackbar = () => {
    setOpenSnackbar(false);
    setError('');
  };

  // هندلر تماس با جمع‌آورنده
  const handleCallCollector = () => {
    const mobile = order?.carrier?.profile?.mobile || order?.user_mobile;
    if (mobile) {
      window.location.href = `tel:${mobile}`;
    } else {
      setError('شماره تماس در دسترس نیست');
      setOpenSnackbar(true);
    }
  };

  // هندلر آپلود عکس
  const handleUploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!orderId || !event.target.files || event.target.files.length === 0) {
      setError('لطفاً یک تصویر انتخاب کنید');
      setOpenSnackbar(true);
      return;
    }

    const file = event.target.files[0];
    if (!file.type.startsWith('image/')) {
      setError('فقط فایل‌های تصویری مجاز هستند');
      setOpenSnackbar(true);
      return;
    }

    try 
    {
      setIsLoading(true);
      const response = await uploadOrderImage(orderId, file);
      setOrder(response.data);
      if (fileInputRef.current) {
        fileInputRef.current.value = ''; // پاک کردن ورودی فایل
      }
    } 
    catch (err: any) 
    {
      if (err.response?.status === 403) 
      {
        setError('شما اجازه انجام این دستور را ندارید.');
        setOpenSnackbar(true);
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      } 
      else 
      {
        setError(err.response?.data?.message || 'خطا در آپلود تصویر');
        setOpenSnackbar(true);
      }
    } 
    finally 
    {
      setIsLoading(false);
    }
  };

  // هندلر باز کردن مدال تصویر
  const handleOpenImageModal = (image: string) => {
    setSelectedImage(image);
    setOpenImageModal(true);
  };

  // هندلر بستن مدال تصویر
  const handleCloseImageModal = () => {
    setOpenImageModal(false);
    setSelectedImage(null);
  };

  if (isLoading) {
    return (
      <AppFrame>
        <Box
          className={styles.container}
          sx={{
            textAlign: 'center',
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: '#f5f5f5',
            direction: 'rtl',
          }}
        >
          <Header title="پکرو - جزئیات سفارش" />
          <Typography sx={{ flex: 1, fontFamily: 'IranYekan, sans-serif' }}>
            در حال بارگذاری...
          </Typography>
          <CustomBottomNavigation />
        </Box>
      </AppFrame>
    );
  }

  if (!order) {
    return (
      <AppFrame>
        <Box
          className={styles.container}
          sx={{
            textAlign: 'center',
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: '#f5f5f5',
            direction: 'rtl',
          }}
        >
          <Header title="پکرو - جزئیات سفارش" />
          <Typography sx={{ flex: 1, fontFamily: 'IranYekan, sans-serif' }}>
            سفارشی یافت نشد
          </Typography>
          <CustomBottomNavigation />
        </Box>
      </AppFrame>
    );
  }

  return (
    <AppFrame>
      <Header title="پکرو - جزئیات سفارش" />
      <Box
        className={styles.container}
        sx={{
          textAlign: 'right',
          minHeight: '100%',
          overflowY: 'auto',
          pb: 10,
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#f5f5f5',
          direction: 'rtl',
        }}
      >
        <Box sx={{ p: 1, flex: 1 }}>
          <Card
            elevation={8}
            sx={{
              borderRadius: 4,
              background: 'linear-gradient(180deg, #E5E9ED 0%, #001A39 100%)',
              color: 'white',
              overflow: 'visible',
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

              {/* Packages */}
              {order.packages && order.packages.length > 0 ? (
                order.packages.map((pkg) => (
                  <Box
                    key={pkg.package_id}
                    sx={{
                      backgroundColor: '#FBFBFB',
                      boxShadow: '0px 4px 16px 0px rgba(18, 18, 18, 0.24)',
                      borderRadius: '16px',
                      p: 2,
                      display: 'flex',
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      mt: 2,
                      width: '100%',
                      gap: 2,
                    }}
                  >
                    <Box sx={{ flex: { xs: '0 0 55%', sm: '0 0 60%' }, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <Box>
                        <Typography variant="body2" sx={{ mb: 1, color: '#000', fontWeight: 'bold', fontFamily: 'IranYekan, sans-serif' }}>
                          {pkg.package_name}: {pkg.quantity} عدد
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1, color: '#000', fontWeight: 'bold', fontFamily: 'IranYekan, sans-serif' }}>
                          بسته‌بندی {pkg.package_name}: {pkg.packaging_quantity} عدد
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ flex: { xs: '0 0 30%', sm: '0 0 30%' }, display: 'flex', justifyContent: 'center' }}>
                      <Image
                        src={pkg.package_name === 'بسته بزرگ' ? '/images/cube-logo.svg' : '/images/small-cube.svg'}
                        alt={`بسته و بسته‌بندی ${pkg.package_name}`}
                        width={100}
                        height={100}
                        style={{ borderRadius: '8px', objectFit: 'contain' }}
                      />
                    </Box>
                  </Box>
                ))
              ) : (
                <Typography sx={{ color: '#000', fontFamily: 'IranYekan, sans-serif', textAlign: 'center', mt: 2 }}>
                  بسته‌ای یافت نشد
                </Typography>
              )}

              {/* Info Boxes */}
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
                {/* نوع مرسوله */}
                <Box
                  sx={{
                    backgroundColor: '#FBFBFB',
                    borderRadius: '20px',
                    p: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    نوع مرسوله
                  </Typography>
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    {order.carrier_type_title}
                  </Typography>
                </Box>

                {/* مجموع مبلغ */}
                <Box
                  sx={{
                    backgroundColor: '#FBFBFB',
                    borderRadius: '20px',
                    p: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    مجموع مبلغ
                  </Typography>
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    {Number(order.total_amount).toLocaleString('fa-IR')} تومان
                  </Typography>
                </Box>

                {/* فرستنده */}
                <Box
                  sx={{
                    backgroundColor: '#FBFBFB',
                    borderRadius: '20px',
                    p: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    فرستنده: {order.user_first_name} {order.user_last_name}
                  </Typography>
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    موبایل: {order.user_mobile}
                  </Typography>
                </Box>

                {/* جمع‌آورنده */}
                <Box
                  sx={{
                    backgroundColor: '#FBFBFB',
                    borderRadius: '20px',
                    p: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    جمع‌آورنده : {order.carrier && order.carrier.profile
                      ? `${order.carrier.profile.first_name} ${order.carrier.profile.last_name}`
                      : 'نامشخص'}
                  </Typography>
                  <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    {order.carrier && order.carrier.profile
                      ? `موبایل: ${order.carrier.profile.mobile}`
                      : 'نامشخص'}
                  </Typography>
                </Box>

                {order.carrier_type_title === 'سایر' && order.carrier_type_text_display && (
                  <Box
                    sx={{
                      backgroundColor: '#FBFBFB',
                      borderRadius: '20px',
                      p: 2,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                      سایر
                    </Typography>
                    <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                      {order.carrier_type_text_display}
                    </Typography>
                  </Box>
                )}

                {/* توضیحات */}
                {order.description && (
                  <Box
                    sx={{
                      backgroundColor: '#FBFBFB',
                      borderRadius: '20px',
                      p: 2,
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <Typography sx={{ color: '#000', fontWeight: 'bold', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                      توضیحات
                    </Typography>
                    <Typography sx={{ color: '#000', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                      {order.description}
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* لیست عکس‌های بارگذاری‌شده */}
              <Box sx={{ mt: 3, textAlign: 'center' }}>
                <Typography sx={{ color: 'white', fontWeight: 'bold', fontSize: '16px', mb: 2, fontFamily: 'IranYekan, sans-serif' }}>
                  لیست عکس‌های بارگذاری‌شده
                </Typography>
                {order.images && order.images.length > 0 ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
                    {order.images.map((img, index) => (
                      <Box
                        key={index}
                        sx={{
                          backgroundColor: '#FBFBFB',
                          borderRadius: '20px',
                          p: 1,
                          minWidth: '100px',
                          textAlign: 'center',
                          cursor: 'pointer',
                        }}
                        onClick={() => handleOpenImageModal(img.image)}
                      >
                        <Image
                          src={`${BASE_URL}${img.image}`}
                          alt={`عکس ${index + 1}`}
                          width={80}
                          height={80}
                          style={{ borderRadius: '8px', objectFit: 'cover' }}
                        />
                        <Typography sx={{ color: '#000', fontSize: '12px', fontFamily: 'IranYekan, sans-serif', mt: 1 }}>
                          عکس {index + 1}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                ) : (
                  <Typography sx={{ color: '#000', fontSize: '14px', fontFamily: 'IranYekan, sans-serif' }}>
                    بدون تصویر
                  </Typography>
                )}

                {/* دکمه آپلود عکس (فقط برای Collector و Admin) */}
                {canUpload && (
                  <Box sx={{ mt: 2 }}>
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      ref={fileInputRef}
                      onChange={handleUploadImage}
                    />
                    <Button
                      onClick={() => fileInputRef.current?.click()}
                      sx={{
                        backgroundColor: '#FFB300',
                        color: '#fff',
                        borderRadius: '20px',
                        px: 4,
                        py: 1.5,
                        fontWeight: 'bold',
                        fontFamily: 'IranYekan, sans-serif',
                        '&:hover': {
                          backgroundColor: '#FFA000',
                        },
                      }}
                    >
                      📁 آپلود عکس
                    </Button>
                  </Box>
                )}
              </Box>

              {/* دکمه‌های پایین */}
              {(order.carrier?.profile?.mobile || order.user_mobile) && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 3 }}>
                  <Button
                    variant="contained"
                    onClick={handleCallCollector}
                    sx={{
                      backgroundColor: '#4caf50',
                      color: '#fff',
                      borderRadius: '20px',
                      py: 2,
                      fontWeight: 'bold',
                      fontSize: '16px',
                      fontFamily: 'IranYekan, sans-serif',
                      '&:hover': {
                        backgroundColor: '#45a049',
                      },
                    }}
                  >
                    📞 تماس با جمع‌آورنده
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        </Box>

        {/* مدال بزرگ‌نمایی تصویر */}
        <Modal open={openImageModal} onClose={handleCloseImageModal}>
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: { xs: '90%', sm: 600 },
              bgcolor: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: 24,
              p: 3,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {selectedImage && (
              <Image
                src={`${BASE_URL}${selectedImage}`}
                alt="تصویر بزرگ‌شده"
                width={500}
                height={500}
                style={{ borderRadius: '8px', objectFit: 'contain', maxWidth: '100%', maxHeight: '70vh' }}
              />
            )}
            <Button
              onClick={handleCloseImageModal}
              sx={{
                mt: 2,
                backgroundColor: '#E0E0E0',
                color: '#000',
                borderRadius: '8px',
                fontFamily: 'IranYekan, sans-serif',
                '&:hover': {
                  backgroundColor: '#D0D0D0',
                },
              }}
            >
              بستن
            </Button>
          </Box>
        </Modal>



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