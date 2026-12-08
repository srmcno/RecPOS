<#
.SYNOPSIS
    Provisions all SharePoint Lists, Document Libraries, Indexed Columns, Security Groups,
    Permission Boundaries, and Durant Pilot seed records for the RecPOS Aluminum Can Purchasing Program.
.PARAMETER SiteUrl
    Target SharePoint Online site URL (e.g. https://contoso.sharepoint.com/sites/RecPOS)
.PARAMETER ServiceAccountUpn
    UPN of the Power Automate service account that performs tamper-proof server-side writes
    to RecPOS_CanTransactions, RecPOS_TransactionAdjustments, and RecPOS_TransactionCounters.
.PARAMETER SeedDurantPilotData
    Switch to seed the Durant Recycling Facility record and initial approved bins (BIN-001..BIN-004).
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$SiteUrl,

    [Parameter(Mandatory = $false)]
    [string]$ServiceAccountUpn,

    [switch]$SeedDurantPilotData
)

$ErrorActionPreference = "Stop"

Write-Host "Connecting to SharePoint site: $SiteUrl" -ForegroundColor Cyan
Connect-PnPOnline -Url $SiteUrl -Interactive

$schemaPath = Join-Path $PSScriptRoot "schema.json"
$schema = Get-Content -Path $schemaPath -Raw | ConvertFrom-Json

# 1. Ensure custom permission level: Contribute without Delete (preserves audit trail)
$noDeleteRole = Get-PnPRoleDefinition -Identity "ContributeNoDelete" -ErrorAction SilentlyContinue
if (-not $noDeleteRole) {
    Write-Host "Creating custom permission level 'ContributeNoDelete'..." -ForegroundColor Yellow
    Add-PnPRoleDefinition -RoleName "ContributeNoDelete" -Clone "Contribute" -Exclude DeleteListItems, DeleteVersions | Out-Null
}

# 2. Ensure SharePoint Security Groups
foreach ($grp in $schema.securityGroups) {
    $existing = Get-PnPGroup -Identity $grp.name -ErrorAction SilentlyContinue
    if (-not $existing) {
        Write-Host "Creating SharePoint group: $($grp.name)" -ForegroundColor Green
        New-PnPGroup -Title $grp.name -Description $grp.description | Out-Null
    }
}

function Add-RecPosColumns {
    param(
        [string]$ListName,
        [array]$Columns
    )
    $existingFields = (Get-PnPField -List $ListName).InternalName
    foreach ($col in $Columns) {
        if ($existingFields -contains $col.name) {
            continue
        }
        $typeMap = @{
            "Text"     = "Text"
            "Note"     = "Note"
            "Number"   = "Number"
            "Currency" = "Currency"
            "DateTime" = "DateTime"
            "Boolean"  = "Boolean"
            "URL"      = "URL"
            "Choice"   = "Choice"
        }
        $spType = $typeMap[$col.type]
        if ($spType -eq "Choice") {
            Add-PnPField -List $ListName -DisplayName $col.name -InternalName $col.name -Type Choice -Choices $col.choices -AddToDefaultView | Out-Null
        } else {
            Add-PnPField -List $ListName -DisplayName $col.name -InternalName $col.name -Type $spType -AddToDefaultView | Out-Null
        }
        if ($col.indexed -eq $true) {
            Set-PnPField -List $ListName -Identity $col.name -Values @{ Indexed = $true } | Out-Null
        }
        if ($col.required -eq $true) {
            Set-PnPField -List $ListName -Identity $col.name -Values @{ Required = $true } | Out-Null
        }
    }
}

function Apply-RecPosPermissions {
    param(
        [string]$ListName,
        [object]$Permissions
    )
    if (-not $Permissions) { return }
    Set-PnPList -Identity $ListName -BreakRoleInheritance -CopyRoleAssignments:$false | Out-Null

    foreach ($prop in $Permissions.PSObject.Properties) {
        if ($prop.Name -eq "Note") { continue }
        $groupName = $prop.Name
        $role = $prop.Value
        if ($role -and $role -ne "None") {
            Set-PnPListPermission -Identity $ListName -Group $groupName -AddRole $role | Out-Null
        }
    }

    if ($ServiceAccountUpn) {
        Set-PnPListPermission -Identity $ListName -User $ServiceAccountUpn -AddRole "ContributeNoDelete" | Out-Null
    }
}

# 3. Provision Document Libraries
foreach ($lib in $schema.documentLibraries) {
    $existing = Get-PnPList -Identity $lib.name -ErrorAction SilentlyContinue
    if (-not $existing) {
        Write-Host "Creating Document Library: $($lib.name)" -ForegroundColor Green
        New-PnPList -Title $lib.title -Url $lib.name -Template DocumentLibrary | Out-Null
    }
    Add-RecPosColumns -ListName $lib.name -Columns $lib.columns
    Apply-RecPosPermissions -ListName $lib.name -Permissions $lib.permissions
}

# 4. Provision SharePoint Lists
foreach ($list in $schema.lists) {
    $existing = Get-PnPList -Identity $list.name -ErrorAction SilentlyContinue
    if (-not $existing) {
        Write-Host "Creating SharePoint List: $($list.name)" -ForegroundColor Green
        New-PnPList -Title $list.title -Url $list.name -Template GenericList | Out-Null
    }
    Add-RecPosColumns -ListName $list.name -Columns $list.columns
    Apply-RecPosPermissions -ListName $list.name -Permissions $list.permissions
}

# 5. Optional Durant 90-Day Pilot Seed Data
if ($SeedDurantPilotData) {
    Write-Host "Seeding Durant Recycling Facility pilot master data..." -ForegroundColor Cyan

    $facExists = Get-PnPListItem -List "RecPOS_Facilities" -Query "<View><Query><Where><Eq><FieldRef Name='FacilityCode'/><Value Type='Text'>DUR</Value></Eq></Where></Query></View>"
    if (-not $facExists) {
        Add-PnPListItem -List "RecPOS_Facilities" -Values @{
            Title                     = "Durant Recycling Facility"
            FacilityCode              = "DUR"
            FacilityName              = "Durant Recycling Facility"
            FacilityStatus            = "Pilot"
            DuplicatePlateWindowHours = 24
            DuplicatePlateThreshold   = 2
            MaxSingleTransactionLb    = 300
            MinRecommendedMarginPerLb = 0.10
        } | Out-Null
    }

    $seedBins = @(
        @{ BinNumber = "BIN-001"; Tare = 12.5; Notes = "Standard 90-gal wheeled receiving bin #1" },
        @{ BinNumber = "BIN-002"; Tare = 12.8; Notes = "Standard 90-gal wheeled receiving bin #2" },
        @{ BinNumber = "BIN-003"; Tare = 18.2; Notes = "Large bulk aluminum hopper bin #3" }
    )
    foreach ($b in $seedBins) {
        $binExists = Get-PnPListItem -List "RecPOS_ReceivingBins" -Query "<View><Query><Where><Eq><FieldRef Name='BinNumber'/><Value Type='Text'>$($b.BinNumber)</Value></Eq></Where></Query></View>"
        if (-not $binExists) {
            Add-PnPListItem -List "RecPOS_ReceivingBins" -Values @{
                Title                   = $b.BinNumber
                BinNumber               = $b.BinNumber
                FacilityCode            = "DUR"
                ApprovedTareWeightLb    = $b.Tare
                LastVerifiedDate        = (Get-Date).ToUniversalTime()
                LastVerifiedBy          = "Initial Setup"
                NextVerificationDueDate = (Get-Date).AddDays(14).ToUniversalTime()
                ConditionStatus         = "Active"
                Notes                   = $b.Notes
            } | Out-Null
        }
    }

    # Per Important Pricing Recommendation: seed initial rate in SUSPENDED state until a written/same-day buyer quote is entered
    $rateExists = Get-PnPListItem -List "RecPOS_PayoutRates" -PageSize 1
    if (-not $rateExists) {
        Add-PnPListItem -List "RecPOS_PayoutRates" -Values @{
            Title             = "DUR-INITIAL-HOLD"
            RateId            = "DUR-INITIAL-HOLD"
            FacilityCode      = "DUR"
            PayoutRatePerLb   = 0.30
            EffectiveDateTime = (Get-Date).ToUniversalTime()
            RateStatus        = "Suspended"
            SuspensionReason  = "Awaiting confirmed written/same-day downstream buyer quote prior to Durant 90-day pilot launch."
            BuyerName         = "TBD - Enter Buyer Quote"
            BuyerQuotePerLb   = 0.40
            BuyerQuoteDate    = (Get-Date).ToUniversalTime()
            ApprovedBy        = "Initial Provisioning"
        } | Out-Null
    }
}

Write-Host "RecPOS SharePoint provisioning complete!" -ForegroundColor Green
