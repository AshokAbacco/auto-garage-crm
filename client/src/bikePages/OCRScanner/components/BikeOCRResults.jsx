import React, { useEffect, useState } from "react";
import {
    FiEdit,
    FiSave,
    FiX,
    FiFileText,
    FiLoader,
    FiZap,
} from "react-icons/fi";
import { tk, btnBase, smallInputClass } from "../../bikeUi";

const OCRResults = ({
    isDark,
    parsedData,
    rawOcrText,
    isEditing,
    setIsEditing,
    editedData,
    setEditedData,
    onSave,
}) => {
    const [autoFilled, setAutoFilled] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const fieldLabels = {
        regNo: "Registration Number",
        regDate: "Registration Date",
        chassisNo: "Chassis Number",
        engineNo: "Engine Number",
        maker: "Maker (Manufacturer)",
        model: "Model",
        variant: "Variant",
        vehicleClass: "Vehicle Class",
        bodyType: "Body Type",
        color: "Colour",
        fuelType: "Fuel Type",
        wheelBase: "Wheel Base",
        mfgDate: "MFG Date",
        seatingCapacity: "Seating Capacity",
        noOfCyl: "No. of Cylinders",
        unladenWt: "Unladen Weight",
        cc: "CC (Cubic Capacity)",
        regFcUpto: "Reg/FC Valid Upto",
        fitUpto: "Fitness Valid Upto",
        insuranceUpto: "Insurance Valid Upto",
        taxUpto: "Tax Valid Upto",
        ownerName: "Owner Name",
        swdOf: "S/W/D Of",
        address: "Address",
    };

    const groupedFields = {
        "🚗 Vehicle Identification": [
            "regNo",
            "regDate",
            "chassisNo",
            "engineNo",
            "maker",
            "model",
            "variant",
        ],
        "⚙️ Vehicle Specifications": [
            "vehicleClass",
            "bodyType",
            "color",
            "fuelType",
            "wheelBase",
            "mfgDate",
            "seatingCapacity",
            "noOfCyl",
            "unladenWt",
            "cc",
        ],
        "🧾 Registration / Validity": [
            "regFcUpto",
            "fitUpto",
            "insuranceUpto",
            "taxUpto",
        ],
        "👤 Ownership": ["ownerName", "swdOf", "address"],
    };

    // Fallback extraction from raw text
    const autoFillFallback = (label) => {
        if (!rawOcrText) return "";
        const raw = rawOcrText.toUpperCase();
        const pattern = new RegExp(
            `${label.replace(/[^A-Z0-9]/gi, ".{0,2}")}[:\\s.-]*([A-Z0-9/.,() &-]+)`,
            "i"
        );
        const match = raw.match(pattern);
        return match ? match[1].trim() : "";
    };

    // Fill data
    useEffect(() => {
        if (parsedData && Object.values(parsedData).some((v) => v)) {
            setEditedData({ ...parsedData });
            setAutoFilled(false);
        } else if (rawOcrText && !autoFilled) {
            const raw = rawOcrText.toUpperCase();
            const extracted = {};
            for (const [key, label] of Object.entries(fieldLabels)) {
                const pattern = new RegExp(
                    `${label.replace(/[^A-Z0-9]/gi, ".{0,2}")}[:\\s.-]*([A-Z0-9/.,() &-]+)`,
                    "i"
                );
                const match = raw.match(pattern);
                extracted[key] = match ? match[1].trim() : "";
            }
            setEditedData(extracted);
            setAutoFilled(true);
        }
    }, [parsedData, rawOcrText, autoFilled, setEditedData]);

    const handleAutoFill = () => {
        const newData = { ...editedData };
        Object.entries(fieldLabels).forEach(([key, label]) => {
            if (!newData[key] || newData[key].trim() === "") {
                newData[key] = autoFillFallback(label);
            }
        });
        setEditedData(newData);
    };

    const handleInputChange = (key, value) => {
        setEditedData((prev) => ({ ...prev, [key]: value }));
    };

    const handleSaveClick = async () => {
        try {
            setIsSaving(true);
            await onSave(isEditing ? editedData : parsedData);
        } catch (err) {
            console.error("Save failed:", err);
        } finally {
            setIsSaving(false);
            setIsEditing(false);
        }
    };

    const displayData = isEditing ? editedData : parsedData || {};

    const t = tk(isDark);
    const saveBtn = (
        <button
            type="button"
            onClick={handleSaveClick}
            disabled={isSaving}
            className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
        >
            {isSaving ? (
                <FiLoader size={14} className="animate-spin" />
            ) : (
                <FiSave size={14} />
            )}
            {isSaving ? "Saving…" : "Save"}
        </button>
    );

    return (
        <div className="space-y-5">
            {/* Toolbar */}
            <div
                className={`flex flex-col gap-3 rounded-xl border-2 p-3 sm:flex-row sm:items-center sm:justify-between ${t.inner}`}
            >
                <div className="flex items-center gap-3">
                    <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
                    >
                        <FiFileText size={14} />
                    </div>
                    <div className="min-w-0">
                        <p className={`text-[14px] font-black ${t.heading}`}>
                            Extracted information
                        </p>
                        <p className={`text-[12px] font-medium ${t.muted}`}>
                            Review, edit or auto-fill missing RC details
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex">
                    <button
                        type="button"
                        onClick={handleAutoFill}
                        className={`${btnBase} col-span-2 h-10 border-2 px-4 ${t.btnGhost}`}
                    >
                        <FiZap size={14} /> Auto-fill missing
                    </button>

                    {!isEditing ? (
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
                        >
                            <FiEdit size={14} /> Edit
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setIsEditing(false)}
                            className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
                        >
                            <FiX size={14} /> Cancel
                        </button>
                    )}
                    {saveBtn}
                </div>
            </div>

            {/* Body */}
            {Object.entries(groupedFields).map(([section, keys]) => (
                <div key={section}>
                    <div className="mb-2 flex items-center gap-3">
                        <h4
                            className={`text-[12px] font-black uppercase tracking-[0.2em] ${t.heading}`}
                        >
                            {section.replace(/^\S+\s+/, "")}
                        </h4>
                        <div
                            className={`h-px flex-1 ${isDark ? "bg-white/10" : "bg-[#CBD5E1]"}`}
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {keys.map((key) => (
                            <div
                                key={key}
                                className={`rounded-xl border-2 p-3 ${t.inner}`}
                            >
                                <label className="mb-1 block text-[12px] font-bold uppercase tracking-wider text-slate-400">
                                    {fieldLabels[key]}
                                </label>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={
                                            editedData?.[key] ||
                                            autoFillFallback(fieldLabels[key]) ||
                                            ""
                                        }
                                        onChange={(e) =>
                                            handleInputChange(key, e.target.value)
                                        }
                                        className={smallInputClass(isDark)}
                                        placeholder="Enter value"
                                    />
                                ) : (
                                    <p
                                        className={`break-words text-[14px] font-bold ${
                                            displayData?.[key] ? t.heading : "text-slate-400"
                                        }`}
                                    >
                                        {displayData?.[key] || "Not found"}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            ))}

            {/* Raw OCR Text */}
            {rawOcrText && (
                <details className={`rounded-xl border-2 p-3 ${t.inner}`}>
                    <summary
                        className={`cursor-pointer text-[12px] font-black uppercase tracking-[0.2em] ${t.heading}`}
                    >
                        Raw OCR text
                    </summary>
                    <pre
                        className={`mt-2 whitespace-pre-wrap font-mono text-[12px] ${t.body}`}
                    >
                        {rawOcrText}
                    </pre>
                </details>
            )}
        </div>
    );
};

export default OCRResults;