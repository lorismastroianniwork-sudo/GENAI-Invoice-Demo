sap.ui.define([
    "project1/controller/BaseController",
    "../model/formatter",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/BusyIndicator",
      "sap/m/MessageBox",

], (BaseController, formatter, Filter, FilterOperator, Sorter, JSONModel, BusyIndicator,MessageBox) => {
    "use strict";

    return BaseController.extend("project1.controller.View2", {
        formatter: formatter,

        onInit() {
            BusyIndicator.show(0);
            this._oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            this._oRouter.getRoute("view2").attachMatched(this._onRouteMatched, this);

        },

        getPage: function () {
            return this.byId("dynamicPageId");
        },

        _onRouteMatched: async function (oEvent) {
            var sJobId = oEvent.getParameter('arguments')['?query'].ID;
            this.callData(sJobId);
        },

        callData: async function (sJobId) {
            try {

                this.i18n = this.getView().getModel("i18n").getResourceBundle();
                var arrayInvoices = [];

                var invoice = await this.getDocumentJobs(sJobId, false);

                var oData = await this.getDocumentJobs(sJobId, true);

                this.getView().setModel(new JSONModel(), "pdfModel");
                var sourcePdf = this._generateBlobFromBase64(oData);

                var oPDFModel = this.getModel("pdfModel");
                oPDFModel.getData().Source = sourcePdf;
                oPDFModel.refresh(true);

                arrayInvoices.push(invoice)

                // Se la fattura è trovata
                if (invoice) {
                    // Creazione dinamica dell'array per HeaderFields con etichette, valori e stati
                    var headerFields = Object.keys(invoice.extraction.headerFields).map(function (key) {
                        var obj = invoice.extraction.headerFields[key];
                        return {
                            Label: obj.label,           // Il nome della proprietà
                            Value: obj.value, // Il valore della proprietà
                            State: obj.confidence > 0.8 ? "Success" : obj.confidence < 0.51 ? "Reject" : "Critical",  // Lo stato della proprietà
                            KeyTab: "02"
                        };
                    });

                    // Creazione dinamica dell'array per LineItems
                    var lineItems = [];
                    if (invoice.extraction.lineItems && invoice.extraction.lineItems.length > 0) {
                        lineItems = invoice.extraction.lineItems.map(function (lineItem, index) {
                            // Estrai tutti i campi del line item
                            var fields = Object.keys(lineItem).map(function (key) {
                                var obj = lineItem[key];
                                return {
                                    Label: obj.label || key,
                                    Value: obj.value || "",
                                    State: obj.confidence > 0.8 ? "Success" : obj.confidence < 0.51 ? "Reject" : "Critical"
                                };
                            });

                            // Aggiungi una riga header per il line item come prima riga nei figli
                            /*   var headerRow = {
                                  Label: "Line Item " + (index + 1),
                                  Value: "",
                                  State: "Default",
                                  isHeader: true
                              };
  
                              return {
                                  Label: "Line Item " + (index + 1),
                                  Value: "",
                                  State: "Default",
                                  isHeader: true,
                                  children: fields
                              }; */

                            return {
                                title: "Line Item " + (index + 1),
                                expanded: false, // Inizialmente collassato
                                fields: fields
                            };
                        });
                    }

                    this.getView().setModel(new JSONModel(invoice), "invoice_new");

                    // Impostiamo l'array HeaderFields e LineItems come nuovo modello
                    this.getView().setModel(new JSONModel({
                        HeaderFields: headerFields,
                        HeaderFieldsAll: headerFields, // Copia per il filtro
                        LineItems: lineItems,
                        LineItemsCount: lineItems.length,
                        editMode: false // Di default non editabile
                    }), "invoiceDetails");

                } else {
                    console.error("Fattura non trovata con ID:", this.ID);
                }

                var oDetailsModel = this.getView().getModel("invoiceDetails");
                if (oDetailsModel) {
                    var aHeaderFields = oDetailsModel.getProperty("/HeaderFields");
                    var headerFieldCount = aHeaderFields.length;
                    //Imposta una nuova proprietà /headerText nel modello "invoiceDetails", contenente una stringa che mostra il numero di campi intestazione. /headerText = "Header Fields (10)"
                    oDetailsModel.setProperty("/headerText", this.i18n.getText("headerFieldsText", [headerFieldCount]));
                }

                /*
                clona profondamente (deep copy) i dati del modello "invoiceDetails", salvandoli in this.oOriginalData.
                JSON.stringify(oDetailsModel.getData()) converte l'oggetto in una stringa JSON.
                JSON.parse(...) trasforma nuovamente la stringa in un nuovo oggetto.
                */
                this.oOriginalData = JSON.parse(JSON.stringify(oDetailsModel.getData()));

                // Crea dinamicamente i Line Items per evitare problemi con flexEnabled
                this._createLineItems(lineItems);

                // Applica i colori ai bottoni del filtro confidence dopo il rendering
                /*  setTimeout(() => {
                     this._applyConfidenceButtonColors();
                 }, 100); */


                /*  var base64PDF= "JVBERi0xLjMKMyAwIG9iago8PC9UeXBlIC9QYWdlCi9QYXJlbnQgMSAwIFIKL1Jlc291cmNlcyAyIDAgUgovQ29udGVudHMgNCAwIFI+PgplbmRvYmoKNCAwIG9iago8PC9GaWx0ZXIgL0ZsYXRlRGVjb2RlIC9MZW5ndGggMTk2Pj4Kc3RyZWFtCnichc9NC8IwDAbg+37Fe9TDujRt1203P6YoIii9y8ApE1ScguCvt05wIoo5JCSEh4QxDUgYi2vQd4hGEqwFEdwGuQtOkL4h0Fuut/CbTFqkKay1j+LW6IRhiHE+z5e92QS+6cLtvIHFE2ZIfoefWGMpKWSKOGGhkoYaFpcCg7osbtXxUGaQNiKOmNi06DfB+NNVKyzLbXW+1C8l+aMYRUISTJw2h3pmVNX7Ivv4REHqH59oIhErGO1nphFW36IF7/PDWmAKZW5kc3RyZWFtCmVuZG9iagoxIDAgb2JqCjw8L1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUiBdCi9Db3VudCAxCi9NZWRpYUJveCBbMCAwIDU5NS4yOCA4NDEuODldCj4+CmVuZG9iago1IDAgb2JqCjw8L1R5cGUgL0ZvbnQKL0Jhc2VGb250IC9IZWx2ZXRpY2EtQm9sZAovU3VidHlwZSAvVHlwZTEKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCjYgMCBvYmoKPDwvVHlwZSAvRm9udAovQmFzZUZvbnQgL0hlbHZldGljYQovU3VidHlwZSAvVHlwZTEKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCjcgMCBvYmoKPDwvVHlwZSAvRm9udAovQmFzZUZvbnQgL0hlbHZldGljYS1PYmxpcXVlCi9TdWJ0eXBlIC9UeXBlMQovRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZwo+PgplbmRvYmoKMiAwIG9iago8PAovUHJvY1NldCBbL1BERiAvVGV4dCAvSW1hZ2VCIC9JbWFnZUMgL0ltYWdlSV0KL0ZvbnQgPDwKL0YxIDUgMCBSCi9GMiA2IDAgUgovRjMgNyAwIFIKPj4KL1hPYmplY3QgPDwKPj4KPj4KZW5kb2JqCjggMCBvYmoKPDwKL1Byb2R1Y2VyIChQeUZQREYgMS43LjIgaHR0cDovL3B5ZnBkZi5nb29nbGVjb2RlLmNvbS8pCi9DcmVhdGlvbkRhdGUgKEQ6MjAyNTAyMTcxMzI1MzkpCj4+CmVuZG9iago5IDAgb2JqCjw8Ci9UeXBlIC9DYXRhbG9nCi9QYWdlcyAxIDAgUgovT3BlbkFjdGlvbiBbMyAwIFIgL0ZpdEggbnVsbF0KL1BhZ2VMYXlvdXQgL09uZUNvbHVtbgo+PgplbmRvYmoKeHJlZgowIDEwCjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDM1MyAwMDAwMCBuIAowMDAwMDAwNzQxIDAwMDAwIG4gCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA4NyAwMDAwMCBuIAowMDAwMDAwNDQwIDAwMDAwIG4gCjAwMDAwMDA1NDEgMDAwMDAgbiAKMDAwMDAwMDYzNyAwMDAwMCBuIAowMDAwMDAwODY1IDAwMDAwIG4gCjAwMDAwMDA5NzQgMDAwMDAgbiAKdHJhaWxlcgo8PAovU2l6ZSAxMAovUm9vdCA5IDAgUgovSW5mbyA4IDAgUgo+PgpzdGFydHhyZWYKMTA3NwolJUVPRgo="
                 // var fullBase64 = "data:application/pdf;base64," + base64PDF;
      
                 var byteCharacters = atob(base64PDF);
                 var byteNumbers = new Array(byteCharacters.length);
                 for (var i = 0; i < byteCharacters.length; i++) {
                     byteNumbers[i] = byteCharacters.charCodeAt(i);
                 }
             
                 var byteArray = new Uint8Array(byteNumbers);
                 var blob = new Blob([byteArray], { type: "application/pdf" });
                 var pdfUrl = URL.createObjectURL(blob); // Crea l'URL per il PDF
             
                 // Ottieni il PDFViewer e imposta la fonte
                 var oPDFViewer = this.getView().byId("pdfViewerId");
                
                     oPDFViewer.setSrc(pdfUrl);
                     oPDFViewer.rerender(); // Forza il rendering*/
            } catch (e) {
                console.log(e)
            } finally {
                BusyIndicator.hide();
            }

        },

        onBack: function () {
            this.getRouter().navTo("view1");
        },

        onSortAscending: function () {
            var oTable = this.byId("headerTable");
            var oBinding = oTable.getBinding("items");

            var oSorter = new sap.ui.model.Sorter("Label", false);  // Ordinamento ascendente

            oBinding.sort(oSorter);
        },

        onSortDescending: function () {
            var oTable = this.byId("headerTable");
            var oBinding = oTable.getBinding("items");

            var oSorter = new Sorter("Label", true);  // Ordinamento discendente

            oBinding.sort(oSorter);
        },

        onSave: async function () {
            try {
                BusyIndicator.show(0);
                var oModelInvoice = this.getView().getModel("invoice_new"); // Modello invoice
                var oModelDetails = this.getView().getModel("invoiceDetails"); // Modello invoiceDetails

                var headerFieldsData = oModelDetails.getProperty("/HeaderFields"); // Header fields modificati
                var lineItemsData = oModelDetails.getProperty("/LineItems"); // Line items modificati

                // Trova la fattura che corrisponde all'ID
                var invoice = oModelInvoice.getData();

                // Se la fattura è trovata, prepara il payload
                if (invoice) {
                    // Prepara il payload per modifyDocumentJobs secondo la struttura API corretta
                    var payload = {
                        languages: ["en"],
                        country: "US",
                        extraction: {
                            headerFields: [],
                            lineItems: []
                        }
                    };

                    // Aggiungi Header Fields al payload come array
                    headerFieldsData.forEach(function (field) {
                        if (field.Label && field.Value !== undefined) {
                            payload.extraction.headerFields.push({
                                name: field.Label.toLowerCase().replace(/\s+/g, ''), // Converti label in name formato API
                                value: field.Value,
                                rawValue: field.RawValue || field.Value, // Usa RawValue se disponibile
                                page: field.page || 1,
                                coordinates: field.coordinates || {
                                    x: 0, y: 0, w: 0, h: 0
                                }
                            });
                        }
                    });

                    // Aggiungi Line Items al payload come array di array
                    lineItemsData.forEach(function (lineItem, index) {
                        var lineItemFields = [];
                        
                        // Se i Line Items hanno una struttura con children (TreeTable)
                        if (lineItem.children && Array.isArray(lineItem.children)) {
                            lineItem.children.forEach(function (field) {
                                if (field.Label && field.Value !== undefined) {
                                    lineItemFields.push({
                                        name: field.Label.toLowerCase().replace(/\s+/g, ''),
                                        value: field.Value,
                                        rawValue: field.RawValue || field.Value,
                                        label: field.Label,
                                        confidence: field.confidence || 0,
                                        model: "ai",
                                        page: field.page || 1,
                                        coordinates: field.coordinates || {
                                            x: 0, y: 0, w: 0, h: 0
                                        }
                                    });
                                }
                            });
                        } else if (lineItem.fields && Array.isArray(lineItem.fields)) {
                            // Se i Line Items hanno una struttura con fields (Panel)
                            lineItem.fields.forEach(function (field) {
                                if (field.Label && field.Value !== undefined) {
                                    lineItemFields.push({
                                        name: field.Label.toLowerCase().replace(/\s+/g, ''),
                                        value: field.Value,
                                        rawValue: field.RawValue || field.Value,
                                        label: field.Label,
                                        confidence: field.confidence || 0,
                                        model: "ai",
                                        page: field.page || 1,
                                        coordinates: field.coordinates || {
                                            x: 0, y: 0, w: 0, h: 0
                                        }
                                    });
                                }
                            });
                        }
                        
                        if (lineItemFields.length > 0) {
                            payload.extraction.lineItems.push(lineItemFields);
                        }
                    });

                    // Chiama modifyDocumentJobs con il payload
                    await this.modifyDocumentJobs(invoice.id, payload);

                    // Disabilita la modalità di editing
                    oModelDetails.setProperty("/editMode", false);

                    // Aggiorna il modello "invoice" con i dati modificati
                    sap.m.MessageToast.show(this.i18n.getText("changesSavedSuccessfully"));
                    //this.getRouter().navTo("view1");
                    this.callData(invoice.id);
                }
            } catch (e) {
                console.log(e);
                //sap.m.MessageBox.error("Errore durante il salvataggio: " + e.message);
            } finally {
                BusyIndicator.hide();
            }
        },

        onConfirm: async function () {
            try {

                MessageBox.confirm(this.i18n.getText("confirmMessage"), {
                    title: this.i18n.getText("conferma"),
                    actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                    onClose: async function (oAction) {
                        if (oAction === MessageBox.Action.YES) {
                            var oModelInvoice = this.getView().getModel("invoice_new"); // Modello invoice
                            // Trova la fattura che corrisponde all'ID
                            var invoice = oModelInvoice.getData();

                            // Se la fattura è trovata, aggiorna i dati
                            if (invoice) {
                                await this.confirmDocumentJobs(invoice.id);
                                // Aggiorna il modello "invoice" con i dati modificati
                                sap.m.MessageToast.show(this.i18n.getText("changesSavedSuccessfully"));
                                //this.getRouter().navTo("view1");
                                this.callData(invoice.id);
                            }
                        }
                    }.bind(this)
                });

            } catch (e) {
                console.log(e);
            } finally {
                BusyIndicator.hide();
            }
        },

        onCancel: function () {
            var oModel = this.getView().getModel("invoiceDetails");

            // Crea una copia dei dati originali e aggiungi editMode = false
            var oRestoredData = JSON.parse(JSON.stringify(this.oOriginalData));
            oRestoredData.editMode = false;

            // Ripristina i dati originali
            oModel.setData(oRestoredData);

            sap.m.MessageToast.show(this.i18n.getText("changesCancelled"));
            this.getPage().setShowFooter(!this.getPage().getShowFooter());
            //  this.getRouter().navTo("view1");
        },

        onValueChange: function (oEvent) {
            var oInput = oEvent.getSource();
            var oBindingContext = oInput.getBindingContext("invoiceDetails");
            var oModel = this.getView().getModel("invoiceDetails");
            var sPath = oBindingContext.getPath();
            var sValue = oInput.getValue();

            // Se la stringa è vuota, imposta lo stato del bottone bianco
            if (sValue.trim() === "") {
                oModel.setProperty(sPath + "/State", "Default");
            } else {
                // Altrimenti, imposta lo stato del bottone  verde
                oModel.setProperty(sPath + "/State", "Success");
            }
        },

        openPreview: function (oEvent) {
            var getLayout = this.byId("flexibleColumnLayout").getLayout();
            if (getLayout === "MidColumnFullScreen") {
                this.byId("flexibleColumnLayout").setLayout("TwoColumnsBeginExpanded");
            } else {
                this.byId("flexibleColumnLayout").setLayout("MidColumnFullScreen");
            }

        },

        onPDFLoaded: function (oEvent) {
            console.log(oEvent);
        },

        onError: function (oEvent) {
            console.log(oEvent);
        },

        onConfidenceFilterChange: function (oEvent) {
            var sSelectedKey = oEvent.getParameter("item").getKey();
            var oModel = this.getView().getModel("invoiceDetails");
            var aAllFields = oModel.getProperty("/HeaderFieldsAll");
            var aFilteredFields = [];

            // Filtra i campi in base alla confidence
            if (sSelectedKey === "all") {
                aFilteredFields = aAllFields;
            } else {
                aFilteredFields = aAllFields.filter(function (field) {
                    if (sSelectedKey === "low") {
                        return field.State === "Reject"; // confidence < 0.51
                    } else if (sSelectedKey === "medium") {
                        return field.State === "Critical"; // confidence 0.51 - 0.8
                    } else if (sSelectedKey === "high") {
                        return field.State === "Success"; // confidence > 0.8
                    }
                    return true;
                });
            }

            // Aggiorna il modello con i campi filtrati
            oModel.setProperty("/HeaderFields", aFilteredFields);
        },

        _createLineItems: function (lineItems) {
            var oContainer = this.byId("lineItemsContainer");
            oContainer.destroyItems(); // Pulisce eventuali items precedenti

            var that = this;
            lineItems.forEach(function (lineItem, index) {
                // Crea un Panel espandibile per ogni line item
                var oPanel = new sap.m.Panel({
                    headerText: lineItem.title,
                    expandable: true,
                    expanded: false,
                    width: "100%",
                    content: []
                });

                // Crea la tabella per i campi del line item
                var oTable = new sap.m.Table({
                    width: "100%",
                    columns: [
                        new sap.m.Column({ width: "0.1%" }),
                        new sap.m.Column({
                            header: new sap.m.Text({ text: that.i18n.getText("label") }),
                            width: "50%"
                        }),
                        new sap.m.Column({
                            header: new sap.m.Text({ text: that.i18n.getText("value") }),
                            width: "100%"
                        })
                    ]
                });

                // Aggiungi i campi alla tabella
                lineItem.fields.forEach(function (field) {
                    var oColumnListItem = new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.FlexBox({
                                justifyContent: "Center",
                                alignItems: "Start",
                                width: "50%",
                                items: [
                                    new sap.m.Button({
                                        text: "",
                                        type: field.State,
                                        icon: "none"
                                    }).addStyleClass("rettangolareButton")
                                ]
                            }),
                            new sap.m.Text({ text: field.Label, width: "50%" }),
                            new sap.m.Input({
                                value: field.Value,
                                editable: {
                                    path: 'invoiceDetails>/editMode',
                                    formatter: function (editMode) {
                                        return editMode === true;
                                    }
                                },
                                width: "100%"
                            })
                        ]
                    });
                    oTable.addItem(oColumnListItem);
                });

                oPanel.addContent(oTable);
                oContainer.addItem(oPanel);
            });
        },

        onEnableEdit: function () {
            //var isRegister = this.getView().getModel("invoice_new").getProperty("status");
            this.getPage().setShowFooter(!this.getPage().getShowFooter());

            // Ottieni il modello invoiceDetails
            var oModel = this.getView().getModel("invoiceDetails");

            // Aggiungi una proprietà editMode al modello per gestire lo stato di editing
            if (!oModel.getProperty("/editMode")) {
                oModel.setProperty("/editMode", true);
            } else {
                oModel.setProperty("/editMode", !oModel.getProperty("/editMode"));
            }

            // Aggiorna il binding di editable per tutti gli input
            oModel.refresh(true);
        },

        onDelete: function () {

            MessageBox.confirm(this.i18n.getText("deleteMultiple"), {
                title: this.i18n.getText("Eliminazione"),
                actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                onClose: async function (oAction) {
                    if (oAction === MessageBox.Action.YES) {
                        // Ottieni gli indici e rimuovi gli elementi
                        var oModelInvoice = this.getView().getModel("invoice_new"); // Modello invoice
                        // Trova la fattura che corrisponde all'ID
                        var invoice = oModelInvoice.getData();
                        var aJobsId = [];
                        aJobsId.push(invoice.id);

                        // Aggiorna il modello e svuota la selezione
                        await this.deleteDocumentJobs(aJobsId);
                        MessageBox.success(this.i18n.getText("deleteSuccess"), {
                           onClose: this.onBack()
                        });
                        
                    }
                }.bind(this)
            });
        },

    });
});
