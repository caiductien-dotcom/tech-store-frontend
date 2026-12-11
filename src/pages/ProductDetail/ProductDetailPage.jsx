import { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import ProductCard from '../../components/common/ProductCard';
import {
    Star,
    ShoppingCart,
    Zap,
    Heart,
    Truck,
    RefreshCw,
    ShieldCheck,
    Minus,
    Plus,
    ChevronRight,
    User,
} from 'lucide-react';
import './ProductDetailPage.css';

export default function ProductDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    // State du lieu
    const [product, setProduct] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    // State tuong tac
    const [selectedImage, setSelectedImage] = useState('');
    const [selectedAttrs, setSelectedAttrs] = useState({});
    const [quantity, setQuantity] = useState(1);
    const [addingToCart, setAddingToCart] = useState(false);
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [activeTab, setActiveTab] = useState('description'); // description | specs | reviews | qa

    // Tai du lieu chi tiet sp va danh gia
    useEffect(() => {
        const fetchDetailData = async () => {
            try {
                setLoading(true);
                setQuantity(1);
                setActiveTab('description');
                const [prodRes, revRes] = await Promise.all([
                    axiosClient.get(`/products/${id}`),
                    axiosClient.get(`/reviews/product/${id}`).catch(() => ({ data: { data: [] } })),
                ]);

                if (prodRes.data?.success && prodRes.data.data) {
                    const prodData = prodRes.data.data;
                    setProduct(prodData);

                    // Chon anh mac dinh
                    const firstImg =
                        prodData.image_url ||
                        (Array.isArray(prodData.images) && prodData.images[0]) ||
                        'https://placehold.co/600x600?text=No+Image';
                    setSelectedImage(firstImg);

                    // Chon bien the dau tien neu co
                    const variants = prodData.variants || prodData.PRODUCT_VARIANT || [];
                    if (variants.length > 0 && variants[0].attributes) {
                        setSelectedAttrs({ ...variants[0].attributes });
                    }

                    // Tai san pham tuong tu cung danh muc
                    if (prodData.category_id) {
                        axiosClient
                            .get('/products', { params: { category_id: prodData.category_id, limit: 6 } })
                            .then((relRes) => {
                                const list = relRes.data?.data || [];
                                setRelatedProducts(
                                    list.filter((item) => String(item.product_id) !== String(id)).slice(0, 5)
                                );
                            })
                            .catch(() => { });
                    }
                }

                if (revRes.data?.data) {
                    setReviews(revRes.data.data);
                }
            } catch (error) {
                console.error('Loi tai chi tiet san pham:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDetailData();

    }, [id]);

    // Danh sach bien the
    const variants = useMemo(() => {
        if (!product) return [];
        return product.variants || product.PRODUCT_VARIANT || [];
    }, [product]);

    // Gom nhom thuoc tinh bien the (Mau sac, Bo nho...)
    const attributeGroups = useMemo(() => {
        const groups = {};
        variants.forEach((v) => {
            if (v.attributes && typeof v.attributes === 'object') {
                Object.entries(v.attributes).forEach(([key, val]) => {
                    if (!groups[key]) groups[key] = new Set();
                    groups[key].add(val);
                });
            }
        });
        const result = {};
        Object.keys(groups).forEach((k) => {
            result[k] = Array.from(groups[k]);
        });
        return result;
    }, [variants]);

    // Tim bien the khop voi lua chon
    const currentVariant = useMemo(() => {
        if (variants.length === 0) return null;
        return (
            variants.find((v) => {
                if (!v.attributes) return false;
                return Object.entries(selectedAttrs).every(([k, val]) => v.attributes[k] === val);
            }) || variants[0]
        );
    }, [variants, selectedAttrs]);

    // Danh sach 5 anh thu nho
    const galleryImages = useMemo(() => {
        if (!product) return [];
        const list = [];
        if (product.image_url) list.push(product.image_url);
        if (Array.isArray(product.images)) {
            product.images.forEach((img) => {
                const url = typeof img === 'string' ? img : img.image_url;
                if (url && !list.includes(url)) list.push(url);
            });
        }
        variants.forEach((v) => {
            if (v.image_url && !list.includes(v.image_url)) list.push(v.image_url);
        });
        return list.length > 0 ? list.slice(0, 5) : ['https://placehold.co/600x600?text=No+Image'];
    }, [product, variants]);

    // Tinh gia va ton kho
    const displayPrice = Number(currentVariant?.price ?? product?.price ?? 0);
    const originalPrice = Number(currentVariant?.original_price ?? product?.original_price ?? 0);
    const discountPercent =
        originalPrice > displayPrice
            ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
            : 0;
    const availableStock = Number(currentVariant?.stock_quantity ?? product?.stock_quantity ?? 0);

    // Chuyen doi thong so ky thuat sang mang cap key-value
    const specEntries = useMemo(() => {
        if (!product?.specifications) return [];
        if (typeof product.specifications === 'object') {
            return Object.entries(product.specifications);
        }
        return [];
    }, [product]);

    // Xu ly chon bien the
    const handleSelectAttr = (attrName, attrValue) => {
        const nextAttrs = { ...selectedAttrs, [attrName]: attrValue };
        setSelectedAttrs(nextAttrs);

        const matched = variants.find((v) =>
            Object.entries(nextAttrs).every(([k, val]) => v.attributes?.[k] === val)
        );
        if (matched?.image_url) {
            setSelectedImage(matched.image_url);
        }
        setQuantity(1);
    };

    // Xu ly them gio hang / mua ngay
    const handleAddToCart = async (redirectToCart = false) => {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
            navigate('/login');
            return;
        }

        try {
            setAddingToCart(true);
            await axiosClient.post('/cart/items', {
                product_id: product.product_id,
                variant_id: currentVariant?.variant_id || null,
                quantity,
            });

            if (redirectToCart) {
                navigate('/cart');
            } else {
                alert('Đã thêm sản phẩm vào giỏ hàng!');
            }
        } catch (error) {
            console.error('Loi them gio hang:', error);
            alert(error.response?.data?.message || 'Không thể thêm vào giỏ hàng!');
        } finally {
            setAddingToCart(false);
        }
    };

    if (loading) {
        return <div className="container pd-loading">Đang tải thông tin sản phẩm...</div>;
    }

    if (!product) {
        return (
            <div className="container pd-not-found">
                <h2>Không tìm thấy sản phẩm</h2>
                <Link to="/search" className="btn-primary">
                    Quay lại danh sách sản phẩm
                </Link>
            </div>
        );
    }

    return (
        <div className="container pd-page-container">
            {/* Breadcrumb */}
            <nav className="pd-breadcrumb">
                <Link to="/">Trang chủ</Link>
                <ChevronRight size={14} />
                {product.category_name && (
                    <>
                        <Link to={`/search?category_id=${product.category_id}`}>{product.category_name}</Link>
                        <ChevronRight size={14} />
                    </>
                )}
                <span className="current">{product.name}</span>
            </nav>

            {/* Khoi chinh 2 cot */}
            <div className="pd-main-card">
                {/* Cot trai: Anh san pham */}
                <div className="pd-gallery-col">
                    <div className="pd-main-image-box">
                        <img src={selectedImage} alt={product.name} />
                    </div>

                    <div className="pd-thumbnails-row">
                        {galleryImages.map((imgUrl, idx) => (
                            <button
                                key={idx}
                                type="button"
                                className={`pd-thumb-btn ${selectedImage === imgUrl ? 'active' : ''}`}
                                onClick={() => setSelectedImage(imgUrl)}
                            >
                                <img src={imgUrl} alt={`Thumb ${idx + 1}`} />
                            </button>
                        ))}
                    </div>
                    <p className="pd-gallery-hint">Bấm vào ảnh nhỏ bên dưới để xem chi tiết</p>
                </div>

                {/* Cot phai: Thong tin & Mua hang */}
                <div className="pd-info-col">
                    <div className="pd-badges-row">
                        <span className="pd-badge-outline">CHÍNH HÃNG</span>
                        {discountPercent > 0 && <span className="pd-badge-dark">GIẢM {discountPercent}%</span>}
                    </div>

                    <h1 className="pd-title">{product.name}</h1>

                    <div className="pd-meta-row">
                        <span>SKU: {currentVariant?.sku || product.sku || `SP-${product.product_id}`}</span>
                        <span className="dot">|</span>
                        <span>Danh mục: {product.category_name || 'Công nghệ'}</span>
                    </div>

                    <div className="pd-rating-row">
                        <div className="pd-stars">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    size={16}
                                    fill={star <= Math.round(product.rating_avg || 5) ? '#f59e0b' : 'none'}
                                    color="#f59e0b"
                                />
                            ))}
                            <strong>{Number(product.rating_avg || 5).toFixed(1)}</strong>
                        </div>
                        <span className="pd-review-count">({reviews.length} đánh giá)</span>
                        <span className="dot">|</span>
                        <span className="pd-sold-count">Đã bán {product.sold_count || 0}</span>
                    </div>

                    {/* Khoi gia */}
                    <div className="pd-price-box">
                        <span className="pd-current-price">{displayPrice.toLocaleString('vi-VN')} ₫</span>
                        {originalPrice > displayPrice && (
                            <>
                                <span className="pd-original-price">{originalPrice.toLocaleString('vi-VN')} ₫</span>
                                <span className="pd-discount-tag">-{discountPercent}%</span>
                            </>
                        )}
                    </div>

                    {/* Chon bien the */}
                    {Object.entries(attributeGroups).map(([attrName, values]) => (
                        <div key={attrName} className="pd-variant-group">
                            <label className="pd-variant-label">{attrName.toUpperCase()}</label>
                            <div className="pd-variant-options">
                                {values.map((val) => {
                                    const isSelected = selectedAttrs[attrName] === val;
                                    return (
                                        <button
                                            key={val}
                                            type="button"
                                            className={`pd-variant-btn ${isSelected ? 'active' : ''}`}
                                            onClick={() => handleSelectAttr(attrName, val)}
                                        >
                                            {val}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {/* So luong */}
                    <div className="pd-quantity-row">
                        <span className="pd-qty-label">Số lượng:</span>
                        <div className="pd-qty-control">
                            <button
                                type="button"
                                disabled={quantity <= 1}
                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            >
                                <Minus size={15} />
                            </button>
                            <input type="text" readOnly value={quantity} />
                            <button
                                type="button"
                                disabled={availableStock > 0 && quantity >= availableStock}
                                onClick={() => setQuantity((q) => q + 1)}
                            >
                                <Plus size={15} />
                            </button>
                        </div>
                        <span className="pd-stock-text">
                            {availableStock > 0 ? `Còn ${availableStock} sản phẩm` : 'Tạm hết hàng'}
                        </span>
                    </div>

                    {/* 3 nut hanh dong: Them gio hang, Mua ngay, Yeu thich */}
                    <div className="pd-actions-row">
                        <button
                            type="button"
                            className="pd-btn-cart"
                            disabled={availableStock <= 0 || addingToCart}
                            onClick={() => handleAddToCart(false)}
                        >
                            <ShoppingCart size={18} />
                            {addingToCart ? 'Đang xử lý...' : 'Thêm vào giỏ hàng'}
                        </button>

                        <button
                            type="button"
                            className="pd-btn-buy"
                            disabled={availableStock <= 0 || addingToCart}
                            onClick={() => handleAddToCart(true)}
                        >
                            <Zap size={18} />
                            Mua ngay
                        </button>

                        <button
                            type="button"
                            className={`pd-btn-wishlist ${isWishlisted ? 'active' : ''}`}
                            onClick={() => setIsWishlisted((prev) => !prev)}
                            title="Thêm vào yêu thích"
                        >
                            <Heart size={18} fill={isWishlisted ? '#ef4444' : 'none'} color={isWishlisted ? '#ef4444' : 'currentColor'} />
                        </button>
                    </div>

                    {/* Khung 3 chinh sach dich vu */}
                    <div className="pd-policies-box">
                        <div className="pd-policy-item">
                            <Truck size={16} />
                            <span>Giao hàng miễn phí – Dự kiến 2-3 ngày</span>
                        </div>
                        <div className="pd-policy-item">
                            <RefreshCw size={16} />
                            <span>Đổi trả miễn phí trong 30 ngày</span>
                        </div>
                        <div className="pd-policy-item">
                            <ShieldCheck size={16} />
                            <span>Bảo hành chính hãng 24 tháng</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Khoi Tab chi tiet: Mo ta / Thong so / Danh gia / Hoi dap */}
            <section className="pd-tabs-section">
                <div className="pd-tabs-header">
                    <button
                        type="button"
                        className={`pd-tab-btn ${activeTab === 'description' ? 'active' : ''}`}
                        onClick={() => setActiveTab('description')}
                    >
                        Mô tả sản phẩm
                    </button>
                    <button
                        type="button"
                        className={`pd-tab-btn ${activeTab === 'specs' ? 'active' : ''}`}
                        onClick={() => setActiveTab('specs')}
                    >
                        Thông số kỹ thuật
                    </button>
                    <button
                        type="button"
                        className={`pd-tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
                        onClick={() => setActiveTab('reviews')}
                    >
                        Đánh giá ({reviews.length})
                    </button>
                    <button
                        type="button"
                        className={`pd-tab-btn ${activeTab === 'qa' ? 'active' : ''}`}
                        onClick={() => setActiveTab('qa')}
                    >
                        Hỏi & Đáp
                    </button>
                </div>

                <div className="pd-tab-panel">
                    {/* Tab 1: Mo ta + bang tom tat thong so */}
                    {activeTab === 'description' && (
                        <div className="pd-description-tab">
                            {specEntries.length > 0 && (
                                <div className="pd-specs-grid">
                                    {specEntries.map(([key, val]) => (
                                        <div key={key} className="pd-spec-cell">
                                            <span className="pd-spec-key">{key}</span>
                                            <strong className="pd-spec-val">{String(val)}</strong>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div className="pd-description-text">
                                {product.description ? (
                                    <p style={{ whiteSpace: 'pre-line' }}>{product.description}</p>
                                ) : (
                                    <p className="pd-muted-text">Chưa có mô tả chi tiết cho sản phẩm này.</p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Tab 2: Bang thong so ky thuat */}
                    {activeTab === 'specs' && (
                        <div>
                            {specEntries.length > 0 ? (
                                <div className="pd-specs-grid">
                                    {specEntries.map(([key, val]) => (
                                        <div key={key} className="pd-spec-cell">
                                            <span className="pd-spec-key">{key}</span>
                                            <strong className="pd-spec-val">{String(val)}</strong>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="pd-muted-text">Đang cập nhật thông số kỹ thuật chi tiết.</p>
                            )}
                        </div>
                    )}

                    {/* Tab 3: Danh gia */}
                    {activeTab === 'reviews' && (
                        <div>
                            {reviews.length === 0 ? (
                                <p className="pd-muted-text">Chưa có đánh giá nào cho sản phẩm này.</p>
                            ) : (
                                <div className="pd-reviews-list">
                                    {reviews.map((rev) => (
                                        <div key={rev.review_id} className="pd-review-item">
                                            <div className="pd-review-header">
                                                <div className="pd-review-user">
                                                    <div className="pd-avatar">
                                                        <User size={16} />
                                                    </div>
                                                    <strong>{rev.user_name || 'Khách hàng'}</strong>
                                                </div>
                                                <div className="pd-review-stars">
                                                    {[1, 2, 3, 4, 5].map((s) => (
                                                        <Star
                                                            key={s}
                                                            size={14}
                                                            fill={s <= rev.rating ? '#f59e0b' : 'none'}
                                                            color="#f59e0b"
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="pd-review-comment">{rev.comment}</p>
                                            {Array.isArray(rev.images) && rev.images.length > 0 && (
                                                <div className="pd-review-images">
                                                    {rev.images.map((img, i) => (
                                                        <img key={i} src={img.image_url || img} alt="Danh gia" />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tab 4: Hoi & Dap */}
                    {activeTab === 'qa' && (
                        <p className="pd-muted-text">Chưa có câu hỏi nào về sản phẩm này. Hãy liên hệ bộ phận hỗ trợ nếu cần tư vấn thêm.</p>
                    )}
                </div>
            </section>

            {/* San pham tuong tu (luoi 5 cot chuan wireframe) */}
            {relatedProducts.length > 0 && (
                <section className="pd-related-section">
                    <h2 className="pd-related-title">SẢN PHẨM TƯƠNG TỰ</h2>
                    <div className="pd-related-grid">
                        {relatedProducts.map((item) => (
                            <ProductCard key={item.product_id} product={item} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}