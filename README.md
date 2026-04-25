# Valorant Utility Hub

Local-first MVP cho viec quan ly tai khoan Valorant va preset true stretch theo huong an toan.

## Tinh nang hien co

- Luu danh sach account cuc bo trong `localStorage`.
- Khong luu password Riot.
- Tab Login Hub gom account vault va launcher trong cung mot man hinh.
- Nut Dang nhap se copy username, danh dau account vua dung va mo Riot Client qua protocol `riotclient://` neu may da ho tro.
- True Stretch: chon NVIDIA/AMD, nhap do phan giai tuy y, quick fill preset pho bien va bam Ap dung de doi desktop resolution tren Windows khi chay bang Electron.
- Co nut Doc resolution ho tro de lay danh sach mode ma Windows/GPU dang expose; nen chon tu danh sach nay neu Ap dung bi tu choi.
- Copy backup JSON cua danh sach account/preset vao clipboard.
- Module shop checker dang trang thai an toan, khong goi endpoint khong chinh thuc.

## Cach chay

```bash
npm install
npm run dev
```

Mo URL Vite hien trong terminal, thuong la `http://localhost:5173`.

Chay nhu app desktop:

```bash
npm run desktop
```

Lenh nay se mo cua so Windows rieng bang Electron va van co hot reload khi sua code.

## Gioi han co chu y

- Ban web-local khong the tu doi resolution Windows, sua NVIDIA/AMD setting, hoac dieu khien Riot Client nhu app desktop native.
- Ban Electron hien tai da chay trong cua so desktop, nhung cac tinh nang native sau nay van can them IPC/native helper rieng.
- Nut Ap dung trong True Stretch goi Windows API khi chay bang Electron. Neu Windows/GPU tu choi resolution, hay tao custom resolution trong NVIDIA/AMD control panel truoc.
- True stretch can 2 viec rieng: Windows doi sang resolution 4:3 va driver scaling dang Full-screen/Full Panel. App chi doi resolution; scaling van phai bat trong NVIDIA/AMD panel.
- Khong trien khai auto-login bang password/token hoac tu dong dien password vao Riot Client vi rui ro bao mat va dieu khoan Riot.
- Khong trien khai check shop bang API khong chinh thuc vi Riot khong co public API cho daily shop Valorant.

## Huong nang cap

- Chuyen sang Tauri de co native helper doi resolution bang Windows API.
- Dung Windows Credential Manager/DPAPI neu sau nay can luu secret hop le.
- Dang ky Riot Developer Portal va chi dung API/RSO chinh thuc neu app can public.
