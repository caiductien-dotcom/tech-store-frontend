import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import ProductCard from '../../components/common/ProductCard';
import { SearchX, SlidersHorizontal, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import './SearchPage.css';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Lay tham so tu URL
  const searchQuery = searchParams.get('search') || '';
  const categoryIdQuery = searchParams.get('category_id') || '';
  const sortQuery = searchParams.get('sort') || 'newest';
  const pageQuery = Number(searchParams.get('page')) || 1;

  // State du lieu
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // State khoang gia
  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') || '');

  // Lay danh sach danh muc
  useEffect(() => {
    axiosClient.get('/categories')
      .then((res) => {
        if (res.data?.data) setCategories(res.data.data);
      })
      .catch((err) => console.error('Loi tai danh muc:', err));
  }, []);

  // Lay san pham khi URL thay doi
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const params = {
          page: pageQuery,
          limit: 12,
          sort: sortQuery,
        };
        if (searchQuery) params.search = searchQuery;
        if (categoryIdQuery) params.category_id = categoryIdQuery;
        if (searchParams.get('min_price')) params.min_price = searchParams.get('min_price');
        if (searchParams.get('max_price')) params.max_price = searchParams.get('max_price');

        const res = await axiosClient.get('/products', { params });
        if (res.data?.success) {
          setProducts(res.data.data || []);
          if (res.data.pagination) {
            setPagination(res.data.pagination);
          }
        }
      } catch (error) {
        console.error('Loi tim kiem san pham:', error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
 }, [searchParams, pageQuery, sortQuery, searchQuery, categoryIdQuery]);
  // Cap nhat bo loc tren URL
  const updateFilter = (key, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set(key, value);
    } else {
      nextParams.delete(key);
    }

    if (key !== 'page') {
      nextParams.set('page', '1');
    }
    setSearchParams(nextParams);
  };

  // Ap dung loc gia
  const handleApplyPrice = (e) => {
    e.preventDefault();
    const nextParams = new URLSearchParams(searchParams);
    if (minPrice) nextParams.set('min_price', minPrice);
    else nextParams.delete('min_price');

    if (maxPrice) nextParams.set('max_price', maxPrice);
    else nextParams.delete('max_price');

    nextParams.set('page', '1');
    setSearchParams(nextParams);
  };

  // Xoa tat ca bo loc
  const handleResetAll = () => {
    setMinPrice('');
    setMaxPrice('');
    setSearchParams({});
  };

  return (
    <div className="container search-page-container">
      {/* Tieu de ket qua */}
      <div className="search-header-bar">
        <div>
          <h1 className="search-page-title">
            {searchQuery
              ? `Kết quả tìm kiếm cho "${searchQuery}"`
              : categoryIdQuery
              ? `Danh mục: ${categories.find((c) => String(c.category_id) === categoryIdQuery)?.name || 'Sản phẩm'}`
              : 'Tất cả sản phẩm'}
          </h1>
          <p className="search-result-count">
            Tìm thấy <strong>{pagination.total}</strong> sản phẩm phù hợp
          </p>
        </div>

        {/* Sap xep san pham */}
        <div className="search-sort-box">
          <span>Sắp xếp theo:</span>
          <select
            value={sortQuery}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="search-sort-select"
          >
            <option value="newest">Mới nhất</option>
            <option value="bestseller">Bán chạy nhất</option>
            <option value="price_asc">Giá: Thấp đến Cao</option>
            <option value="price_desc">Giá: Cao đến Thấp</option>
          </select>
        </div>
      </div>

      <div className="search-main-layout">
        {/* Sidebar bo loc */}
        <aside className="search-sidebar">
          <div className="sidebar-header">
            <SlidersHorizontal size={18} />
            <h3>BỘ LỌC TÌM KIẾM</h3>
          </div>

          {/* Loc theo danh muc */}
          <div className="filter-group">
            <h4>Danh mục sản phẩm</h4>
            <ul className="filter-category-list">
              <li>
                <button
                  className={`filter-cat-btn ${!categoryIdQuery ? 'active' : ''}`}
                  onClick={() => updateFilter('category_id', '')}
                >
                  Tất cả danh mục
                </button>
              </li>
              {categories.map((cat) => (
                <li key={cat.category_id}>
                  <button
                    className={`filter-cat-btn ${categoryIdQuery === String(cat.category_id) ? 'active' : ''}`}
                    onClick={() => updateFilter('category_id', String(cat.category_id))}
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Loc theo khoang gia */}
          <div className="filter-group">
            <h4>Khoảng giá (VNĐ)</h4>
            <form onSubmit={handleApplyPrice} className="filter-price-form">
              <div className="price-inputs-row">
                <input
                  type="number"
                  placeholder="₫ TỪ"
                  min="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
                <span>-</span>
                <input
                  type="number"
                  placeholder="₫ ĐẾN"
                  min="0"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary filter-apply-btn">
                Áp dụng
              </button>
            </form>
          </div>

          {/* Xoa bo loc */}
          <button onClick={handleResetAll} className="btn-outline filter-reset-btn">
            <RotateCcw size={15} /> Xóa tất cả bộ lọc
          </button>
        </aside>

        {/* Danh sach san pham */}
        <main className="search-content">
          {loading ? (
            <div className="search-loading">Đang tải danh sách sản phẩm...</div>
          ) : products.length === 0 ? (
            /* Hien thi khi khong co san pham */
            <div className="search-empty-state">
              <div className="empty-icon-wrapper">
                <SearchX size={56} strokeWidth={1.5} />
              </div>
              <h3>Không tìm thấy sản phẩm nào</h3>
              <p>
                Rất tiếc, không có sản phẩm nào khớp với từ khóa{' '}
                {searchQuery ? <strong>"{searchQuery}"</strong> : 'hoặc bộ lọc hiện tại'}.
                Hãy thử kiểm tra lại chính tả hoặc sử dụng từ khóa chung chung hơn.
              </p>
              <button onClick={handleResetAll} className="btn-primary">
                Xóa bộ lọc & Xem tất cả sản phẩm
              </button>
            </div>
          ) : (
            <>
              <div className="search-products-grid">
                {products.map((product) => (
                  <ProductCard key={product.product_id} product={product} />
                ))}
              </div>

              {/* Phan trang */}
              {pagination.totalPages > 1 && (
                <div className="search-pagination">
                  <button
                    className="page-btn"
                    disabled={pageQuery <= 1}
                    onClick={() => updateFilter('page', String(pageQuery - 1))}
                  >
                    <ChevronLeft size={18} />
                  </button>

                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      className={`page-btn ${pageQuery === pageNum ? 'active' : ''}`}
                      onClick={() => updateFilter('page', String(pageNum))}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    className="page-btn"
                    disabled={pageQuery >= pagination.totalPages}
                    onClick={() => updateFilter('page', String(pageQuery + 1))}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}