// Free cards live in the shop's Supabase project, in tables of their own (my-wed/supabase/free.sql).
// The anon key is public: the database functions decide what it may do.
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** `code` is the reason given by the database ("bad_date", "too_many"...), or "offline", "config", "http". */
export class ApiError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const call = async (path: string, init: RequestInit) => {
  if (!URL_ || !KEY) throw new ApiError("config");
  const res = await fetch(`${URL_}${path}`, {
    ...init,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, ...init.headers },
  }).catch(() => {
    throw new ApiError("offline");
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
    // P0001: raised by our own functions; 23505: the code is taken
    if (body?.code === "P0001" && body.message) throw new ApiError(body.message);
    throw new ApiError(body?.code === "23505" ? "taken" : "http");
  }
  return res;
};

export const rpc = async <T>(fn: string, body: Record<string, unknown>): Promise<T> => {
  const res = await call(`/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json() as Promise<T>;
};

/** Uploads a photo under a name handed out by free_upload; returns its public address. */
export const uploadFile = async (path: string, blob: Blob) => {
  await call(`/storage/v1/object/free/${path}`, {
    method: "POST",
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "max-age=31536000" },
    body: blob,
  });
  return `${URL_}/storage/v1/object/public/free/${path}`;
};

/** Removes photos a card no longer uses. Best effort: a leftover file harms nothing. */
export const removeFiles = async (paths: string[]) => {
  if (!paths.length) return;
  await call("/storage/v1/object/free", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: paths }),
  }).catch(() => undefined);
};

export const explain = (e: unknown) => {
  const code = e instanceof ApiError ? e.code : "";
  const known: Record<string, string> = {
    offline: "Không có kết nối mạng. Vui lòng kiểm tra và thử lại.",
    config: "Trang chưa được nối với máy chủ lưu thiệp.",
    bad_date: "Ngày cưới phải từ hôm nay đến tối đa 2 năm nữa.",
    bad_data: "Có thông tin chưa hợp lệ hoặc quá dài. Vui lòng kiểm tra lại các mục đã điền.",
    too_many: "Hệ thống đã đạt giới hạn tạo thiệp trong ngày. Vui lòng thử lại vào ngày mai, bản nháp vẫn được lưu.",
    too_fast: "Bạn vừa tạo nhiều thiệp liên tiếp. Vui lòng đợi 10 phút, bản nháp vẫn được lưu.",
    too_many_blank: "Hôm nay đã có 5 thiệp chưa điền tên hoặc ngày cưới. Vui lòng điền đủ tên và ngày cưới rồi tạo link.",
    robot: "Trình duyệt này đang chạy tự động nên không tạo được thiệp. Vui lòng mở trang bằng Chrome, Safari hoặc Zalo.",
    too_many_files: "Thiệp này đã tải lên quá nhiều ảnh, không thêm ảnh mới được nữa.",
    bad_phone: "Số điện thoại chưa đúng. Vui lòng nhập số di động Việt Nam gồm 10 số.",
    bad_pass: "Mật khẩu cần từ 6 đến 64 ký tự.",
    paid_couple: "Thiệp đã thanh toán chỉ dùng cho cặp đôi ban đầu. Cặp đôi khác vui lòng tạo thiệp mới.",
    not_found: "Không tìm thấy thiệp, hoặc link sửa không đúng.",
  };
  return known[code] ?? "Máy chủ đang bận, vui lòng thử lại sau ít phút.";
};
