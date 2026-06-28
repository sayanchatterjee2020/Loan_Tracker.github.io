import { initializeApp }
    from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    query,
    where,
    updateDoc,
    deleteDoc,
    doc
}
    from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBb40rrzGFrAtp3bvK4P0DTMFHjHcj6on8",
    authDomain: "loan-b9a78.firebaseapp.com",
    projectId: "loan-b9a78",
    storageBucket: "loan-b9a78.firebasestorage.app",
    messagingSenderId: "285521306220",
    appId: "1:285521306220:web:85e6d8295adda825592e49"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.addLoan = async () => {

    const name =
        document.getElementById("name").value.trim();

    const amount =
        Number(document.getElementById("amount").value);

    const interest =
        document.getElementById("interest").checked;

    if (!name || !amount) {
        alert("Enter data");
        return;
    }

    const q = query(
        collection(db, "loans"),
        where("name", "==", name)
    );

    const snap = await getDocs(q);

    if (!snap.empty) {

        const existing = snap.docs[0];

        await updateDoc(
            doc(db, "loans", existing.id),
            {
                principal:
                    existing.data().principal + amount
            }
        );

    } else {

        await addDoc(
            collection(db, "loans"),
            {
                name,
                principal: amount,
                interestEnabled: interest,
                createdAt: Date.now()
            }
        );

    }

    document.getElementById("name").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("interest").checked = false;

    loadLoans();
};

function calculateDue(loan) {

    if (!loan.interestEnabled) {
        return loan.principal;
    }

    const days =
        Math.floor(
            (Date.now() - loan.createdAt)
            / (1000 * 60 * 60 * 24)
        );

    const periods =
        Math.floor(days / 7);

    const interest =
        loan.principal * 0.025 * periods;

    return loan.principal + interest;
}

window.makePayment = async (id) => {

    const snap =
        await getDocs(collection(db, "loans"));

    let loanDoc = null;

    snap.forEach(d => {
        if (d.id === id) {
            loanDoc = {
                id: d.id,
                ...d.data()
            };
        }
    });

    if (!loanDoc) return;

    const due =
        calculateDue(loanDoc);

    const paid =
        Number(prompt(`Pending ₹${due}\nEnter Payment Amount`));

    if (!paid || paid <= 0) {
        return;
    }

    const remaining =
        due - paid;

    if (remaining <= 0) {

        await deleteDoc(
            doc(db, "loans", id)
        );

    } else {

        await updateDoc(
            doc(db, "loans", id),
            {
                principal: remaining,
                createdAt: Date.now()
            }
        );

    }

    loadLoans();
};

window.loadLoans = async () => {

    const search =
        document.getElementById("search")
            .value
            .toLowerCase();

    const snap =
        await getDocs(collection(db, "loans"));

    const div =
        document.getElementById("loanList");

    div.innerHTML = "";

    let totalPending = 0;

    snap.forEach(d => {

        const loan = d.data();

        if (
            !loan.name.toLowerCase()
                .includes(search)
        ) {
            return;
        }

        const due =
            calculateDue(loan);

        totalPending += due;

        div.innerHTML += `

<div class="loan-card">

<h3>${loan.name}</h3>

<p>
Due:
₹${loan.principal.toFixed(2)}
</p>

<div class="btn-group">

<button
class="pay-btn"
onclick="makePayment('${d.id}')">
Pay Amount
</button>

</div>

</div>

`;

    });

    document.getElementById(
        "totalPending"
    ).innerText =
        `Total Pending ₹${totalPending.toFixed(2)}`;

};

loadLoans();