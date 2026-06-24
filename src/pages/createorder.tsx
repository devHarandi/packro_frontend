import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Button,
  TextField,
  IconButton,
  Switch,
  Modal,
  Snackbar,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import Header from '@/components/common/Header';
import AppFrame from '@/components/common/AppFrame';
import CustomBottomNavigation from '@/components/common/CustomBottomNavigation';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { getCarrierTypes } from '@/services/carrier';
import { getPackages } from '@/services/package';
import { getAddresses, createAddress } from '@/services/address';
import { createOrder } from '@/services/order';
import { CreateOrderRequest } from '@/types/order';
import styles from '../components/feature/styles/Home.module.css';
import { CarrierType } from '@/types/carrier';
import { Package } from '@/types/package';
import { Address, CreateAddressRequest } from '@/types/address';

export default function CreateOrder() {
  const [carrierTypes, setCarrierTypes] = useState<CarrierType[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedCarrierType, setSelectedCarrierType] = useState<number | ''>('');
  const [carrierTypeText, setCarrierTypeText] = useState<string>(''); // برای "سایر"
  const [selectedAddress, setSelectedAddress] = useState<number | ''>('');
  const [isSameDayDelivery] = useState<boolean>(false); // همیشه غیرفعال
  const [description, setDescription] = useState<string>('');
  const [packageQuantities, setPackageQuantities] = useState<{ [key: number]: { quantity: number; packaging_quantity: number } }>({});
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [newAddress, setNewAddress] = useState<{ name: string; address: string; location: string }>({ name: '', address: '', location: '' });
  const [error, setError] = useState<string>('');
  const [openSnackbar, setOpenSnackbar] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const router = useRouter();

  // بارگذاری داده‌ها
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [carrierTypesData, packagesData, addressesData] = await Promise.all([
          getCarrierTypes(),
          getPackages(),
          getAddresses(),
        ]);
        setCarrierTypes(carrierTypesData.filter((type) => type.is_active));
        setPackages(packagesData.filter((pkg) => pkg.is_active));
        setAddresses(addressesData);
        // تنظیم مقادیر اولیه برای بسته‌ها
        const initialQuantities = packagesData.reduce((acc, pkg) => ({
          ...acc,
          [pkg.id]: { quantity: 0, packaging_quantity: 0 },
        }), {});
        setPackageQuantities(initialQuantities);
      } catch (err: any) {
        setError(err.response?.data?.message || 'خطا در بارگذاری داده‌ها');
        setOpenSnackbar(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // محاسبه جمع کل هزینه‌ها
  const totalCost = useMemo(() => {
    return packages.reduce((total, pkg) => {
      const { quantity, packaging_quantity } = packageQuantities[pkg.id] || { quantity: 0, packaging_quantity: 0 };
      const price = parseFloat(pkg.price) * quantity;
      const packagingPrice = parseFloat(pkg.packaging_price) * packaging_quantity;
      return total + price + packagingPrice;
    }, 0);
  }, [packages, packageQuantities]);

  // هندلر انتخاب نوع باربری
  const handleCarrierTypeSelect = (carrierTypeId: number) => {
    setSelectedCarrierType(carrierTypeId);
    setCarrierTypeText(''); // پاک کردن متن "سایر" هنگام تغییر نوع
  };

  // هندلر افزایش/کاهش تعداد
  const handleIncrement = (packageId: number, field: 'quantity' | 'packaging_quantity') => {
    setPackageQuantities((prev) => ({
      ...prev,
      [packageId]: {
        ...prev[packageId],
        [field]: prev[packageId][field] + 1,
      },
    }));
  };

  const handleDecrement = (packageId: number, field: 'quantity' | 'packaging_quantity') => {
    setPackageQuantities((prev) => ({
      ...prev,
      [packageId]: {
        ...prev[packageId],
        [field]: prev[packageId][field] > 0 ? prev[packageId][field] - 1 : 0,
        ...(field === 'quantity' && prev[packageId][field] === 1 ? { packaging_quantity: 0 } : {}), // صفر کردن بسته‌بندی
      },
    }));
  };

  // هندلر تغییر آدرس
  const handleAddressChange = (event: any) => {
    setSelectedAddress(event.target.value as number);
  };

  // مدیریت باز و بسته شدن مدال
  const handleOpenModal = () => setOpenModal(true);
  const handleCloseModal = () => {
    setOpenModal(false);
    setNewAddress({ name: '', address: '', location: '' });
  };

  // مدیریت انتخاب لوکیشن از MapComponent
  const handleLocationSelect = (location: { latitude: number; longitude: number; address?: string }) => {
    setNewAddress((prev) => ({
      ...prev,
      location: JSON.stringify({ latitude: location.latitude, longitude: location.longitude }),
      address: location.address || prev.address || '',
    }));
  };

  // مدیریت افزودن آدرس جدید
  const handleAddAddress = async () => {
    if (!newAddress.name || !newAddress.address || !newAddress.location) {
      setError('لطفاً تمام فیلدهای آدرس و لوکیشن را پر کنید');
      setOpenSnackbar(true);
      return;
    }

    let location;
    try {
      location = JSON.parse(newAddress.location);
    } catch {
      setError('لوکیشن نامعتبر است');
      setOpenSnackbar(true);
      return;
    }

    const addressData: CreateAddressRequest = {
      name: newAddress.name,
      address: newAddress.address,
      latitude: location.latitude.toString(),
      longitude: location.longitude.toString(),
    };

    setIsLoading(true);
    setError('');

    try {
      const response = await createAddress(addressData);
      setAddresses([...addresses, response.data]);
      setSelectedAddress(response.data.id);
      handleCloseModal();
    } catch (err: any) {
      setError(err.response?.data?.message || 'خطا در افزودن آدرس');
      setOpenSnackbar(true);
    } finally {
      setIsLoading(false);
    }
  };

  // ثبت سفارش
  const handleCreateOrder = async () => {
    if (!selectedCarrierType) {
      setError('لطفاً نوع باربری را انتخاب کنید');
      setOpenSnackbar(true);
      return;
    }
    const isOtherCarrier = carrierTypes.find((type) => type.id === selectedCarrierType)?.title === 'سایر';
    if (isOtherCarrier && !carrierTypeText.trim()) {
      setError('لطفاً نام شرکت پستی را وارد کنید');
      setOpenSnackbar(true);
      return;
    }
    if (!selectedAddress) {
      setError('لطفاً آدرس را انتخاب کنید');
      setOpenSnackbar(true);
      return;
    }
    const selectedPackages = packages
      .filter((pkg) => packageQuantities[pkg.id]?.quantity > 0 || packageQuantities[pkg.id]?.packaging_quantity > 0)
      .map((pkg) => ({
        package_id: pkg.id,
        quantity: packageQuantities[pkg.id].quantity,
        packaging_quantity: packageQuantities[pkg.id].packaging_quantity,
      }));
    if (selectedPackages.length === 0) {
      setError('لطفاً حداقل یک بسته انتخاب کنید');
      setOpenSnackbar(true);
      return;
    }

    const orderData: CreateOrderRequest = {
      carrier_type_id: selectedCarrierType,
      address_id: selectedAddress,
      is_same_day_delivery: isSameDayDelivery,
      description,
      packages: selectedPackages,
      ...(isOtherCarrier && { carrier_type_text: carrierTypeText.trim() }),
    };

    setIsLoading(true);
    setError('');

    try 
    {
      const response = await createOrder(orderData);
      router.push(`/searching/`+response.data.id);
    } 
    catch (err: any) 
    {
      setError(err.response?.data?.message || 'خطا در ثبت سفارش');
      setOpenSnackbar(true);
    } 
    finally 
    {
      setIsLoading(false);
    }
  };

  // مدیریت بستن Toast
  const handleCloseSnackbar = () => {
    setOpenSnackbar(false);
    setError('');
  };

  // بارگذاری دینامیک MapComponent
  const Map = useMemo(
    () =>
      dynamic(
        () =>
          import('@/components/common/MapComponent').then((mod) => mod.default),
        {
          loading: () => <p>نقشه در حال بارگذاری است...</p>,
          ssr: false,
        }
      ),
    []
  );

  return (
    <AppFrame>
       <Header title="ایجاد سفارش" />
      <Box
        className={styles.container}
        sx={{
          direction: 'rtl',
          textAlign: 'right',
          minHeight: '100%',
          overflowY: 'auto',
          pb: 14,
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#f5f5f5',
        }}
      >

        <Box sx={{ p: 2, flexGrow: 1 }}>
          {/* Same Day Delivery Switch */}
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Typography variant="body1" sx={{ flex: 1, fontFamily: 'IranYekan, sans-serif' }}>
              ارسال فوری
            </Typography>
            <Switch
              checked={isSameDayDelivery}
              disabled
              sx={{
                '& .MuiSwitch-switchBase.Mui-checked': {
                  color: '#007AFF',
                },
                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                  backgroundColor: '#007AFF',
                },
                '& .MuiSwitch-switchBase.Mui-disabled': {
                  color: '#cccccc',
                },
                '& .MuiSwitch-switchBase.Mui-disabled + .MuiSwitch-track': {
                  backgroundColor: '#cccccc',
                },
              }}
            />
          </Box>

          {/* Carrier Type Section */}
          <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold', fontFamily: 'IranYekan, sans-serif' }}>
            نوع باربری
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {carrierTypes.map((type) => (
              <Button
                key={type.id}
                variant="outlined"
                onClick={() => handleCarrierTypeSelect(type.id)}
                disabled={isLoading}
                sx={{
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${selectedCarrierType === type.id ? '#007AFF' : '#E0E0E0'}`,
                  borderRadius: '8px',
                  color: selectedCarrierType === type.id ? '#007AFF' : '#000',
                  textTransform: 'none',
                  px: 2,
                  py: 1,
                  fontFamily: 'IranYekan, sans-serif',
                  '&:hover': {
                    border: '1px solid #007AFF',
                    backgroundColor: '#F5F5F5',
                  },
                  '&:disabled': {
                    border: '1px solid #cccccc',
                    color: '#cccccc',
                  },
                }}
              >
                {type.title}
              </Button>
            ))}
          </Box>

          {/* Other Carrier TextField */}
          {carrierTypes.find((type) => type.id === selectedCarrierType)?.title === 'سایر' && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle1" sx={{ mb: 1, fontFamily: 'IranYekan, sans-serif' }}>
                نام شرکت پستی
              </Typography>
              <TextField
                fullWidth
                placeholder="نام شرکت پستی را اینجا بنویسید"
                value={carrierTypeText}
                onChange={(e) => setCarrierTypeText(e.target.value)}
                variant="outlined"
                disabled={isLoading}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: '#FFFFFF',
                    borderRadius: '8px',
                    '& fieldset': {
                      borderColor: '#E0E0E0',
                    },
                    '&:hover fieldset': {
                      borderColor: '#007AFF',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#007AFF',
                    },
                  },
                  '& input': {
                    textAlign: 'right',
                    fontFamily: 'IranYekan, sans-serif',
                  },
                }}
              />
            </Box>
          )}

          {/* Packages Section */}
          {packages.map((pkg) => {
            const isPackageSelected = packageQuantities[pkg.id]?.quantity > 0;
            return (
              <Box
                key={pkg.id}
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
                  {/* بسته */}
                  <Box>
                    <Typography variant="h6" sx={{ mb: 1, fontFamily: 'IranYekan, sans-serif' }}>
                      {pkg.name}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1, color: '#666', fontFamily: 'IranYekan, sans-serif' }}>
                      تعداد بسته‌ها را وارد کنید
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <IconButton
                        onClick={() => handleDecrement(pkg.id, 'quantity')}
                        disabled={isLoading}
                        sx={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #CBCBCB',
                          borderRadius: '8px',
                          width: 32,
                          height: 32,
                          '&:hover': {
                            backgroundColor: '#F5F5F5',
                            borderColor: '#E53935',
                          },
                        }}
                      >
                        <RemoveIcon sx={{ color: '#E53935' }} />
                      </IconButton>
                      <TextField
                        value={packageQuantities[pkg.id]?.quantity || 0}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                          const value = Number(e.target.value);
                          if (value >= 0) {
                            setPackageQuantities((prev) => ({
                              ...prev,
                              [pkg.id]: { ...prev[pkg.id], quantity: value, packaging_quantity: value === 0 ? 0 : prev[pkg.id].packaging_quantity },
                            }));
                          }
                        }}
                        variant="outlined"
                        placeholder="تعداد"
                        type="number"
                        disabled={isLoading}
                        sx={{
                          flex: 1,
                          '& .MuiOutlinedInput-root': {
                            backgroundColor: '#FFFFFF',
                            borderRadius: '8px',
                            height: 32,
                            '& fieldset': {
                              borderColor: '#CBCBCB',
                            },
                            '&:hover fieldset': {
                              borderColor: '#007AFF',
                            },
                            '&.Mui-focused fieldset': {
                              borderColor: '#007AFF',
                            },
                          },
                          '& input': {
                            textAlign: 'center',
                            padding: '0 8px',
                            fontFamily: 'IranYekan, sans-serif',
                          },
                        }}
                      />
                      <IconButton
                        onClick={() => handleIncrement(pkg.id, 'quantity')}
                        disabled={isLoading}
                        sx={{
                          borderRadius: '8px',
                          width: 32,
                          height: 32,
                          backgroundColor: '#001A39',
                          color: '#fff',
                          '&:hover': {
                            backgroundColor: '#001A39',
                            color: '#fff',
                          },
                        }}
                      >
                        <AddIcon sx={{ color: '#fff' }} />
                      </IconButton>
                    </Box>
                  </Box>
                  {/* بسته‌بندی */}
                  <Box>
                    <Typography variant="h6" sx={{ mb: 1, fontFamily: 'IranYekan, sans-serif' }}>
                      بسته‌بندی {pkg.name}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1, color: '#666', fontFamily: 'IranYekan, sans-serif' }}>
                      تعداد بسته‌بندی‌ها را وارد کنید
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <IconButton
                        onClick={() => handleDecrement(pkg.id, 'packaging_quantity')}
                        disabled={isLoading || !isPackageSelected}
                        sx={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #CBCBCB',
                          borderRadius: '8px',
                          width: 32,
                          height: 32,
                          '&:hover': {
                            backgroundColor: '#F5F5F5',
                            borderColor: '#E53935',
                          },
                          '&:disabled': {
                            backgroundColor: '#f5f5f5',
                            borderColor: '#cccccc',
                          },
                        }}
                      >
                        <RemoveIcon sx={{ color: isPackageSelected ? '#E53935' : '#cccccc' }} />
                      </IconButton>
                      <TextField
                        value={packageQuantities[pkg.id]?.packaging_quantity || 0}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                          const value = Number(e.target.value);
                          if (value >= 0 && isPackageSelected) {
                            setPackageQuantities((prev) => ({
                              ...prev,
                              [pkg.id]: { ...prev[pkg.id], packaging_quantity: value },
                            }));
                          }
                        }}
                        variant="outlined"
                        placeholder="تعداد"
                        type="number"
                        disabled={isLoading || !isPackageSelected}
                        sx={{
                          flex: 1,
                          '& .MuiOutlinedInput-root': {
                            backgroundColor: '#FFFFFF',
                            borderRadius: '8px',
                            height: 32,
                            '& fieldset': {
                              borderColor: '#CBCBCB',
                            },
                            '&:hover fieldset': {
                              borderColor: isPackageSelected ? '#007AFF' : '#cccccc',
                            },
                            '&.Mui-focused fieldset': {
                              borderColor: isPackageSelected ? '#007AFF' : '#cccccc',
                            },
                            '&.Mui-disabled': {
                              backgroundColor: '#f5f5f5',
                            },
                          },
                          '& input': {
                            textAlign: 'center',
                            padding: '0 8px',
                            fontFamily: 'IranYekan, sans-serif',
                          },
                        }}
                      />
                      <IconButton
                        onClick={() => handleIncrement(pkg.id, 'packaging_quantity')}
                        disabled={isLoading || !isPackageSelected}
                        sx={{
                          borderRadius: '8px',
                          width: 32,
                          height: 32,
                          backgroundColor: isPackageSelected ? '#001A39' : '#cccccc',
                          color: '#fff',
                          '&:hover': {
                            backgroundColor: isPackageSelected ? '#001A39' : '#cccccc',
                            color: '#fff',
                          },
                        }}
                      >
                        <AddIcon sx={{ color: '#fff' }} />
                      </IconButton>
                    </Box>
                  </Box>
                </Box>
                <Box sx={{ flex: { xs: '0 0 30%', sm: '0 0 30%' }, display: 'flex', justifyContent: 'center' }}>
                  <Image
                    src={pkg.name === 'بسته بزرگ' ? '/images/cube-logo.svg' : '/images/small-cube.svg'}
                    alt={`بسته و بسته‌بندی ${pkg.name}`}
                    width={100}
                    height={100}
                    style={{ borderRadius: '8px', objectFit: 'contain' }}
                  />
                </Box>
              </Box>
            );
          })}

          {/* Address Selection Section */}
          <Typography variant="subtitle1" sx={{ mt: 2, fontWeight: 'bold', fontFamily: 'IranYekan, sans-serif' }}>
            انتخاب آدرس
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1, mb: 2 }}>
            <FormControl sx={{ flex: 2 }}>
              <InputLabel sx={{ fontFamily: 'IranYekan, sans-serif' }}>انتخاب آدرس</InputLabel>
              <Select
                value={selectedAddress}
                label="انتخاب آدرس"
                onChange={handleAddressChange}
                disabled={isLoading}
                sx={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '8px',
                  textAlign: 'right',
                  '& .MuiSelect-select': {
                    textAlign: 'right',
                    fontFamily: 'IranYekan, sans-serif',
                  },
                }}
              >
                {addresses.length === 0 ? (
                  <MenuItem disabled>آدرسی موجود نیست</MenuItem>
                ) : (
                  addresses.map((addr) => (
                    <MenuItem key={addr.id} value={addr.id} sx={{ fontFamily: 'IranYekan, sans-serif' }}>
                      {addr.name}
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>
            <Button
              variant="contained"
              onClick={handleOpenModal}
              disabled={isLoading}
              sx={{
                backgroundColor: '#001A39',
                color: '#fff',
                flex: 1,
                padding: '16px',
                borderRadius: '8px',
                textTransform: 'none',
                fontFamily: 'IranYekan, sans-serif',
                '&:hover': {
                  backgroundColor: '#003087',
                },
              }}
            >
              افزودن آدرس
            </Button>
          </Box>

          {/* Description TextArea */}
          <Typography variant="subtitle1" sx={{ mt: 2, fontWeight: 'bold', fontFamily: 'IranYekan, sans-serif' }}>
            توضیحات
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={4}
            value={description}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
            placeholder="توضیحات خود را اینجا بنویسید"
            variant="outlined"
            disabled={isLoading}
            sx={{
              mt: 1,
              '& .MuiOutlinedInput-root': {
                backgroundColor: '#FFFFFF',
                borderRadius: '8px',
                '& fieldset': {
                  borderColor: '#E0E0E0',
                },
                '&:hover fieldset': {
                  borderColor: '#007AFF',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#007AFF',
                },
              },
              '& textarea': {
                textAlign: 'right',
                fontFamily: 'IranYekan, sans-serif',
              },
            }}
          />

          {/* Total Cost Box */}
          <Box
            sx={{
              backgroundColor: '#FBFBFB',
              boxShadow: '0px 4px 16px 0px rgba(18, 18, 18, 0.24)',
              borderRadius: '16px',
              p: 2,
              mt: 2,
              width: '100%',
              textAlign: 'center',
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 'bold', fontFamily: 'IranYekan, sans-serif', color: '#001A39' }}>
              جمع کل هزینه: {totalCost.toLocaleString('fa-IR')} تومان
            </Typography>
          </Box>

          {/* Submit Button */}
          <Button
            variant="contained"
            fullWidth
            onClick={handleCreateOrder}
            disabled={isLoading}
            sx={{
              mt: 2,
              backgroundColor: '#001A39',
              color: '#fff',
              padding: '16px',
              borderRadius: '8px',
              textTransform: 'none',
              fontFamily: 'IranYekan, sans-serif',
              fontWeight: 'bold',
              '&:hover': {
                backgroundColor: '#003087',
              },
              '&:disabled': {
                backgroundColor: '#cccccc',
              },
            }}
          >
            {isLoading ? 'در حال ثبت...' : 'ثبت سفارش'}
          </Button>

          {/* Modal for Adding Address */}
          <Modal open={openModal} onClose={handleCloseModal}>
            <Box
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: { xs: '90%', sm: 400 },
                bgcolor: '#FFFFFF',
                borderRadius: '16px',
                boxShadow: 24,
                p: 3,
                direction: 'rtl',
              }}
            >
              <Typography variant="h6" sx={{ mb: 2, fontFamily: 'IranYekan, sans-serif' }}>
                افزودن آدرس جدید
              </Typography>
              <TextField
                fullWidth
                label="نام"
                value={newAddress.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNewAddress({ ...newAddress, name: e.target.value })
                }
                variant="outlined"
                sx={{
                  mb: 2,
                  fontFamily: 'IranYekan, sans-serif',
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderRadius: '8px',
                    },
                    '&:hover fieldset': {
                      borderColor: '#007AFF',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#007AFF',
                    },
                  },
                  '& input': {
                    textAlign: 'right',
                    fontFamily: 'IranYekan, sans-serif',
                  },
                }}
              />
              <TextField
                fullWidth
                label="آدرس"
                value={newAddress.address}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNewAddress({ ...newAddress, address: e.target.value })
                }
                variant="outlined"
                sx={{
                  mb: 2,
                  fontFamily: 'IranYekan, sans-serif',
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderRadius: '8px',
                    },
                    '&:hover fieldset': {
                      borderColor: '#007AFF',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#007AFF',
                    },
                  },
                  '& input': {
                    textAlign: 'right',
                    fontFamily: 'IranYekan, sans-serif',
                  },
                }}
              />
              <Map onLocationSelect={handleLocationSelect} />
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={handleCloseModal}
                  sx={{ borderColor: '#E0E0E0', color: '#000', fontFamily: 'IranYekan, sans-serif' }}
                >
                  لغو
                </Button>
                <Button
                  variant="contained"
                  onClick={handleAddAddress}
                  sx={{ backgroundColor: '#001A39', color: '#fff', fontFamily: 'IranYekan, sans-serif' }}
                  disabled={!newAddress.name || !newAddress.address || !newAddress.location}
                >
                  افزودن
                </Button>
              </Box>
            </Box>
          </Modal>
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