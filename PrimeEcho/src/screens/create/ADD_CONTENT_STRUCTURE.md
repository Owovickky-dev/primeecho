# Add Content screen structure (reference for Post Product & Shoutout)

This doc describes how the Add Content flow is laid out so Post Product and Create Shoutout can match it for button visibility.

---

## 1. CreateContentScreen (list – “My Content”)

**Layout:**
```
View (container)
  LinearGradient (full-screen background)
  SafeAreaView edges={['top']}   ← top safe area only; content can extend to bottom
    Header (fixed row)
      [Back]  |  "My Content" + accent bar  |  [Add Content button]
    Content
      loading ? <Loading/> : <ScrollView> (grid or empty state with "Add Content" CTA)
```

**Why the Add Content button is always visible:**  
The primary action is in the **header** (top right), not in the scroll. So it’s always on screen.

---

## 2. AddContentScreen (form – “Add Content” / “Update Content”)

**Layout:**
```
View (container)
  LinearGradient (background)
  SafeAreaView edges={['top']}
    Header (fixed)
      [Back]  |  "Add Content" / "Update Content" + accent  |  [spacer]
    ScrollView (flex: 1)
      Form fields only (title, description, category, tags, products, type, thumbnail, content)
    Footer (fixed, outside ScrollView)
      [optional upload progress]
      [Submit button: "Add Content" / "Update Content"]
      [optional note text]
  Modal (product picker when open)
```

**Why the submit button is always visible:**  
The submit button lives in a **fixed footer** below the ScrollView. The footer is not inside the scroll content, so the button stays at the bottom of the screen and doesn’t get cut off by the tab bar.

**Footer style:**  
`paddingHorizontal`, `paddingVertical`, `borderTopWidth: 1`. No bottom safe-area padding in the current file; add `paddingBottom: insets.bottom + tabBarExtra` if the tab bar covers the button.

---

## Apply the same idea to Post Product & Shoutout

- **Post Product (CreateProductScreen):**  
  Use the same pattern as AddContentScreen: **fixed footer** below the ScrollView for the “Create Product” button, with bottom padding (e.g. `insets.bottom + TAB_BAR_EXTRA + spacing[4]`) so it sits above the tab bar.

- **Create Shoutout (CreateShoutoutScreen):**  
  Same pattern: **fixed footer** below the ScrollView for the “Create Shoutout Auction” button, with bottom padding (e.g. `insets.bottom + spacing[8]`) so it’s always visible (tab bar is hidden on this screen).

- **List screens (e.g. “My Content”):**  
  If the main action is “add new”, put it in the **header** (like the Add Content button on CreateContentScreen) so it’s always visible.
