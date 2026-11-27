"""
Easy Shop - Streamlit edition (Supabase backend)

Storefront  : /            (search, products, product details, one-step COD checkout)
Admin panel : /?page=admin (login, product CRUD + image upload, orders, store settings)

Uses the same Supabase project / schema.sql as the Next.js version.
"""
import html
import re
import uuid
from datetime import datetime, timezone

import pandas as pd
import streamlit as st
from supabase import Client, create_client

# --------------------------------------------------------------------------- #
# Config
# --------------------------------------------------------------------------- #
CURRENCY = "Rs "                 # change to "$", "AED ", etc.
BUCKET = "product-images"
STATUSES = ["Pending", "Confirmed", "Delivered"]
GRID_COLS = 4

st.set_page_config(
    page_title="Online Store", page_icon="🛍️", layout="wide",
    initial_sidebar_state="collapsed",
)

CSS = """
<style>
html, body, [data-testid="stMain"], section.main { scroll-behavior: smooth; }
#MainMenu, footer, header[data-testid="stHeader"] { display: none; }
.block-container { max-width: 1150px; padding-top: 1.2rem; padding-bottom: 3rem; }

.brand { font-size: 1.5rem; font-weight: 800; color: #0f766e; letter-spacing: -.02em; }
.contact { display: flex; gap: .5rem; justify-content: flex-end; flex-wrap: wrap; }
.pill { display: inline-flex; align-items: center; gap: .4rem; padding: .55rem 1rem;
        border-radius: 12px; font-weight: 600; font-size: .9rem; text-decoration: none !important; }
.pill.solid { background: #0d9488; color: #fff !important; }
.pill.solid:hover { background: #0f766e; }
.pill.ghost { background: #fff; color: #334155 !important; border: 1px solid #e2e8f0; }
.pill.ghost:hover { background: #f1f5f9; }
.pill.big { padding: .8rem 1.6rem; font-size: 1.05rem; }

.hero { background: #fff; border: 1px solid #e2e8f0; border-radius: 24px;
        padding: 3.5rem 2rem; margin: 1rem 0 2rem; }
.hero h1 { font-size: clamp(2rem, 5vw, 3.2rem); line-height: 1.1; color: #0f172a;
           max-width: 640px; margin: 0 0 .8rem; padding: 0; font-weight: 800; }
.hero p { color: #64748b; font-size: 1.1rem; margin: 0 0 1.6rem; }

.pwrap { position: relative; }
.pimg { width: 100%; aspect-ratio: 1/1; object-fit: cover; border-radius: 12px;
        display: block; background: #f1f5f9; }
.pimg.ph { display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: .9rem; }
.badge { position: absolute; top: 8px; left: 8px; background: #0f172a; color: #fff;
         font-size: .72rem; padding: .2rem .6rem; border-radius: 999px; }
.pname { font-weight: 600; color: #0f172a; margin-top: .4rem; min-height: 2.6em; line-height: 1.3; }
.pprice { font-weight: 800; color: #0f766e; margin-bottom: .5rem; }

div.stButton > button,
div[data-testid="stFormSubmitButton"] > button { width: 100%; border-radius: 12px; font-weight: 600; }
.footer { text-align: center; color: #64748b; font-size: .85rem; margin-top: 3rem;
          padding-top: 1.5rem; border-top: 1px solid #e2e8f0; }
.footer a { color: #0f766e; }
</style>
"""
st.markdown(CSS, unsafe_allow_html=True)


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #
def money(n) -> str:
    n = float(n or 0)
    return f"{CURRENCY}{n:,.0f}" if n == int(n) else f"{CURRENCY}{n:,.2f}"


def digits(s) -> str:
    return re.sub(r"\D", "", str(s or ""))


def flash(msg: str):
    st.session_state["flash"] = msg


def show_flash():
    msg = st.session_state.pop("flash", None)
    if msg:
        st.success(msg)


try:
    SUPABASE_URL = st.secrets["SUPABASE_URL"]
    SUPABASE_KEY = st.secrets["SUPABASE_ANON_KEY"]
except Exception:
    st.error(
        "Supabase keys are missing. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to "
        "`.streamlit/secrets.toml` (local) or App -> Settings -> Secrets (Streamlit Cloud)."
    )
    st.stop()


@st.cache_resource
def public_client() -> Client:
    """Anonymous client shared by all visitors (read products/settings, place orders)."""
    return create_client(SUPABASE_URL, SUPABASE_KEY)


@st.cache_data(ttl=20, show_spinner=False)
def load_settings() -> dict:
    rows = public_client().table("settings").select("*").eq("id", 1).limit(1).execute().data
    return rows[0] if rows else {}


@st.cache_data(ttl=20, show_spinner=False)
def load_products() -> list:
    res = public_client().table("products").select("*").order("created_at", desc=True).execute()
    return res.data or []


# --------------------------------------------------------------------------- #
# STOREFRONT
# --------------------------------------------------------------------------- #
@st.dialog("Product details", width="large")
def product_dialog(p: dict):
    """Product details + one-step Cash-on-Delivery checkout (no account needed)."""
    done = st.session_state.get("order_done")
    if done:
        st.success("✅ Order placed!")
        st.markdown(f"Thank you, **{done['name']}**. We will contact you soon to confirm.")
        st.markdown(
            f'<div style="background:#f0fdfa;border-radius:16px;padding:1rem 1.5rem;text-align:center">'
            f'<div style="color:#0f766e">Your Order ID</div>'
            f'<div style="font-size:2rem;font-weight:800;color:#115e59">ORD-{done["no"]}</div></div>',
            unsafe_allow_html=True,
        )
        st.caption(f"{done['line']} - pay {done['total']} on delivery.")
        if st.button("Continue shopping", type="primary"):
            st.session_state.pop("order_done", None)
            st.rerun()
        return

    left, right = st.columns(2)
    with left:
        if p.get("image_url"):
            st.markdown(f'<img class="pimg" src="{html.escape(p["image_url"])}" alt="">', unsafe_allow_html=True)
        else:
            st.markdown('<div class="pimg ph">No image</div>', unsafe_allow_html=True)

    with right:
        st.subheader(p["name"])
        st.markdown(f"#### :green[{money(p['price'])}]")
        if p.get("description"):
            st.write(p["description"])

        if not p.get("in_stock"):
            st.warning("This product is currently out of stock.")
            return

        qty = int(st.number_input("Quantity", min_value=1, max_value=99, value=1, step=1, key=f"qty_{p['id']}"))

        with st.form("order_form"):
            name = st.text_input("Full name")
            phone = st.text_input("Phone number")
            addr = st.text_area("Delivery address", height=80)
            st.radio("Payment method", ["Cash on Delivery"], horizontal=True)
            submitted = st.form_submit_button(f"Order now · {money(p['price'] * qty)}", type="primary")

        if submitted:
            if len(name.strip()) < 2 or len(digits(phone)) < 5 or len(addr.strip()) < 5:
                st.error("Please enter your name, a valid phone number and your full delivery address.")
            else:
                try:
                    res = public_client().rpc("place_order", {
                        "p_product_id": p["id"], "p_quantity": qty,
                        "p_name": name, "p_phone": phone, "p_address": addr,
                    }).execute()
                    st.session_state["order_done"] = {
                        "no": res.data, "name": name.strip(),
                        "line": f"{qty} × {p['name']}", "total": money(p["price"] * qty),
                    }
                    st.rerun(scope="fragment")
                except Exception:
                    st.error("We could not place your order. Please check your details and try again.")


def product_card(p: dict):
    with st.container(border=True):
        if p.get("image_url"):
            img = f'<img class="pimg" src="{html.escape(p["image_url"])}" alt="" loading="lazy">'
        else:
            img = '<div class="pimg ph">No image</div>'
        badge = "" if p.get("in_stock") else '<span class="badge">Out of stock</span>'
        st.markdown(f'<div class="pwrap">{img}{badge}</div>', unsafe_allow_html=True)
        st.markdown(
            f'<div class="pname">{html.escape(p["name"])}</div><div class="pprice">{money(p["price"])}</div>',
            unsafe_allow_html=True,
        )
        label = "Buy now" if p.get("in_stock") else "View details"
        if st.button(label, key=f"buy_{p['id']}", type="primary"):
            st.session_state.pop("order_done", None)
            product_dialog(p)


def storefront():
    try:
        settings = load_settings()
        products = load_products()
    except Exception:
        st.error("Could not load the store right now. Please try again in a moment.")
        st.stop()

    name = settings.get("business_name") or "My Store"
    phone = (settings.get("phone") or "").strip()
    wa = digits(settings.get("whatsapp"))

    # ---- Header: brand | search | phone + WhatsApp ----
    c1, c2, c3 = st.columns([2, 3, 3], vertical_alignment="center")
    c1.markdown(f'<div class="brand">{html.escape(name)}</div>', unsafe_allow_html=True)
    query = c2.text_input("Search", placeholder="🔍  Search products", label_visibility="collapsed", key="q")
    links = ""
    if phone:
        links += f'<a class="pill ghost" href="tel:{html.escape(phone)}">📞 {html.escape(phone)}</a>'
    if wa:
        links += f'<a class="pill solid" href="https://wa.me/{wa}" target="_blank" rel="noopener">💬 WhatsApp</a>'
    c3.markdown(f'<div class="contact">{links}</div>', unsafe_allow_html=True)

    # ---- Hero ----
    st.markdown(
        '<div class="hero"><h1>Quality products, delivered to your door.</h1>'
        '<p>Pick what you like, fill in one short form, and pay when it arrives.</p>'
        '<a class="pill solid big" href="#products" target="_self">Shop now ↓</a></div>',
        unsafe_allow_html=True,
    )

    # ---- Product grid ----
    st.header("Products", anchor="products")
    s = (query or "").strip().lower()
    items = [x for x in products if s in x["name"].lower()] if s else products

    if not items:
        st.info(f"No products match “{query}”." if s else "No products yet. Please check back soon.")
    for i in range(0, len(items), GRID_COLS):
        cols = st.columns(GRID_COLS)
        for col, p in zip(cols, items[i:i + GRID_COLS]):
            with col:
                product_card(p)

    st.markdown(
        f'<div class="footer">© {datetime.now().year} {html.escape(name)}. Cash on delivery available. '
        f'· <a href="?page=admin" target="_self">Admin</a></div>',
        unsafe_allow_html=True,
    )


# --------------------------------------------------------------------------- #
# ADMIN
# --------------------------------------------------------------------------- #
def upload_image(sb: Client, f) -> str:
    ext = f.name.rsplit(".", 1)[-1].lower() if "." in f.name else "jpg"
    path = f"{uuid.uuid4().hex}.{ext}"
    sb.storage.from_(BUCKET).upload(path, f.getvalue(), {"content-type": f.type or "image/jpeg"})
    return str(sb.storage.from_(BUCKET).get_public_url(path)).rstrip("?")


def delete_image(sb: Client, url: str | None):
    if url and f"/{BUCKET}/" in url:
        try:
            sb.storage.from_(BUCKET).remove([url.rstrip("?").split("/")[-1]])
        except Exception:
            pass


def toggle_stock(sb: Client, pid: str):
    sb.table("products").update({"in_stock": st.session_state[f"stk_{pid}"]}).eq("id", pid).execute()
    st.cache_data.clear()


@st.dialog("Edit product", width="large")
def edit_dialog(sb: Client, p: dict):
    with st.form("edit_form"):
        name = st.text_input("Name", value=p["name"])
        price = st.number_input("Price", min_value=0.0, step=1.0, value=float(p["price"]), format="%.2f")
        desc = st.text_area("Description", value=p.get("description") or "", height=120)
        stock = st.checkbox("In stock", value=p["in_stock"])
        if p.get("image_url"):
            st.image(p["image_url"], width=120, caption="Current image")
        img = st.file_uploader("Replace image (optional)", type=["png", "jpg", "jpeg", "webp"])
        save = st.form_submit_button("Save changes", type="primary")
    if save:
        if not name.strip():
            st.error("Name is required.")
            return
        try:
            row = {"name": name.strip(), "price": price, "description": desc, "in_stock": stock}
            if img:
                row["image_url"] = upload_image(sb, img)
            sb.table("products").update(row).eq("id", p["id"]).execute()
            if img:
                delete_image(sb, p.get("image_url"))
            st.cache_data.clear()
            flash("Product updated.")
            st.rerun()
        except Exception as e:
            st.error(f"Could not save: {e}")


def products_tab(sb: Client):
    products = sb.table("products").select("*").order("created_at", desc=True).execute().data or []

    with st.expander("➕ Add new product", expanded=not products):
        with st.form("add_product", clear_on_submit=True):
            name = st.text_input("Name")
            price = st.number_input("Price", min_value=0.0, step=1.0, format="%.2f")
            desc = st.text_area("Description", height=100)
            stock = st.checkbox("In stock", value=True)
            img = st.file_uploader("Image", type=["png", "jpg", "jpeg", "webp"])
            add = st.form_submit_button("Add product", type="primary")
        if add:
            if not name.strip():
                st.error("Name is required.")
            else:
                try:
                    url = upload_image(sb, img) if img else None
                    sb.table("products").insert({
                        "name": name.strip(), "price": price, "description": desc,
                        "in_stock": stock, "image_url": url,
                    }).execute()
                    st.cache_data.clear()
                    flash("Product added.")
                    st.rerun()
                except Exception as e:
                    st.error(f"Could not add product: {e}")

    st.subheader(f"Products ({len(products)})")
    for p in products:
        with st.container(border=True):
            c = st.columns([1, 4, 2, 1, 1], vertical_alignment="center")
            if p.get("image_url"):
                c[0].image(p["image_url"], width=64)
            else:
                c[0].write("—")
            c[1].markdown(f"**{p['name']}**  \n{money(p['price'])}")
            c[2].toggle("In stock", value=p["in_stock"], key=f"stk_{p['id']}",
                        on_change=toggle_stock, args=(sb, p["id"]))
            if c[3].button("✏️", key=f"edit_{p['id']}", help="Edit"):
                edit_dialog(sb, p)
            if c[4].button("🗑️", key=f"del_{p['id']}", help="Delete"):
                sb.table("products").delete().eq("id", p["id"]).execute()
                delete_image(sb, p.get("image_url"))
                st.cache_data.clear()
                flash(f"Deleted “{p['name']}”.")
                st.rerun()


def orders_tab(sb: Client):
    c1, c2 = st.columns([6, 1], vertical_alignment="center")
    if c2.button("🔄 Refresh"):
        st.rerun()
    orders = sb.table("orders").select("*").order("created_at", desc=True).execute().data or []
    c1.subheader(f"Orders ({len(orders)})")
    if not orders:
        st.info("No orders yet.")
        return

    df = pd.DataFrame([{
        "_id": o["id"],
        "Order ID": f"ORD-{o['order_number']}",
        "Date": o["created_at"][:16].replace("T", " "),
        "Customer": o["customer_name"],
        "Phone": o["phone"],
        "Address": o["address"],
        "Product": o["product_name"],
        "Qty": o["quantity"],
        "Total": money(o["total"]),
        "Status": o["status"],
    } for o in orders])

    ver = st.session_state.get("orders_ver", 0)
    edited = st.data_editor(
        df, hide_index=True, width="stretch", key=f"orders_editor_{ver}",
        disabled=[c for c in df.columns if c != "Status"],
        column_config={
            "_id": None,
            "Status": st.column_config.SelectboxColumn("Status", options=STATUSES, required=True),
        },
    )
    changed = edited.index[edited["Status"] != df["Status"]]
    if len(changed):
        st.warning(f"{len(changed)} unsaved status change(s).")
        if st.button("Save status changes", type="primary"):
            for i in changed:
                sb.table("orders").update({"status": edited.at[i, "Status"]}).eq("id", df.at[i, "_id"]).execute()
            st.session_state["orders_ver"] = ver + 1
            flash("Order status updated.")
            st.rerun()


def settings_tab(sb: Client):
    rows = sb.table("settings").select("*").eq("id", 1).limit(1).execute().data
    cur = rows[0] if rows else {}
    st.subheader("Store settings")
    with st.form("settings_form"):
        bn = st.text_input("Business name", value=cur.get("business_name", ""))
        ph = st.text_input("Phone number", value=cur.get("phone", ""), placeholder="+92 300 1234567")
        wa = st.text_input("WhatsApp number", value=cur.get("whatsapp", ""),
                           placeholder="923001234567 (country code, no +)")
        save = st.form_submit_button("Save settings", type="primary")
    if save:
        if not bn.strip():
            st.error("Business name is required.")
        else:
            sb.table("settings").upsert({
                "id": 1, "business_name": bn.strip(), "phone": ph.strip(), "whatsapp": wa.strip(),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }).execute()
            st.cache_data.clear()
            flash("Settings saved.")
            st.rerun()


def admin_logout(msg: str | None = None):
    sb = st.session_state.pop("admin_client", None)
    st.session_state.pop("admin_email", None)
    try:
        if sb:
            sb.auth.sign_out()
    except Exception:
        pass
    if msg:
        flash(msg)
    st.rerun()


def admin_login():
    _, mid, _ = st.columns([1, 1.2, 1])
    with mid:
        show_flash()
        st.markdown("### 🔒 Admin login")
        with st.form("login"):
            email = st.text_input("Email")
            pw = st.text_input("Password", type="password")
            go = st.form_submit_button("Log in", type="primary")
        st.markdown('<a href="?page=store" target="_self">← Back to store</a>', unsafe_allow_html=True)
    if go:
        try:
            # One client PER SESSION, so one admin's login is never shared with visitors.
            sb = create_client(SUPABASE_URL, SUPABASE_KEY)
            sb.auth.sign_in_with_password({"email": email.strip(), "password": pw})
            st.session_state["admin_client"] = sb
            st.session_state["admin_email"] = email.strip()
            st.rerun()
        except Exception:
            mid.error("Wrong email or password.")


def admin_dashboard():
    sb: Client = st.session_state["admin_client"]
    try:
        if not sb.auth.get_session():      # also refreshes an expired token
            return admin_logout("Session expired. Please log in again.")
    except Exception:
        return admin_logout("Session expired. Please log in again.")

    a, b, c = st.columns([5, 2, 1], vertical_alignment="center")
    a.markdown('<div class="brand">Store admin</div>', unsafe_allow_html=True)
    a.caption(st.session_state.get("admin_email", ""))
    b.markdown('<div class="contact"><a class="pill ghost" href="?page=store" target="_self">View store</a></div>',
               unsafe_allow_html=True)
    if c.button("Log out"):
        admin_logout()

    show_flash()
    t1, t2, t3 = st.tabs(["📦 Products", "🧾 Orders", "⚙️ Store settings"])
    try:
        with t1:
            products_tab(sb)
        with t2:
            orders_tab(sb)
        with t3:
            settings_tab(sb)
    except Exception as e:
        st.error(f"Something went wrong: {e}")


def admin():
    if st.session_state.get("admin_client"):
        admin_dashboard()
    else:
        admin_login()


# --------------------------------------------------------------------------- #
# Router
# --------------------------------------------------------------------------- #
if st.query_params.get("page") == "admin":
    admin()
else:
    storefront()
